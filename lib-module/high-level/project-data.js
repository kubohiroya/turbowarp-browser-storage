import { StorageError, requireText } from '../errors.js';
import { decodeList, decodeSnapshot, decodeValue, encodeList, encodeValue, parseJson } from './serialization.js';
const SCALAR = '';
const LIST = 'list';
const STRUCTURED_DATA_ID = 'kubohiroyastructureddata';
/** Moves data between the running project and plain JSON values. */
export class ProjectData {
    constructor(runtime) {
        this.runtime = runtime;
    }
    read(kind, name, context) {
        requireText(name, 'The name');
        if (kind === 'structured')
            return parseJson(String(this.structured('toJson', { NAME: name }, context)));
        const variable = findVariable(context.target, name, kind);
        return kind === 'list' ? encodeList(variable.value, name) : encodeValue(variable.value, name);
    }
    write(kind, name, data, context) {
        requireText(name, 'The name');
        if (kind === 'structured') {
            this.structured('parseJson', { NAME: name, TEXT: JSON.stringify(data) }, context);
            return;
        }
        const value = kind === 'list' ? decodeList(data) : decodeValue(data);
        const variable = findVariable(context.target, name, kind);
        if (variable.isCloud)
            throw new StorageError('CLOUD_VARIABLE', `"${name}" is a cloud variable. Load into another variable first.`);
        assign(variable, value);
    }
    readSnapshot(scope, context) {
        if (scope !== 'project' && scope !== 'sprite' && scope !== 'global') {
            throw new StorageError('INVALID_ARGUMENT', `Unknown scope: ${scope}`);
        }
        const targets = scope === 'sprite' ? [context.target]
            : this.originals().filter(target => scope === 'project' || target.isStage);
        return { scope, targets: targets.map(captureTarget) };
    }
    /** Checks everything before changing anything. Returns the entries that matched nothing. */
    writeSnapshot(data, context) {
        const snapshot = decodeSnapshot(data);
        const changes = [];
        const skipped = [];
        for (const saved of snapshot.targets) {
            const target = snapshot.scope === 'sprite' ? context.target
                : this.originals().find(({ isStage, sprite }) => isStage === saved.isStage && (isStage || sprite.name === saved.name));
            const entries = [
                ...Object.entries(saved.variables).map(([name, value]) => [name, SCALAR, decodeValue(value)]),
                ...Object.entries(saved.lists).map(([name, value]) => [name, LIST, decodeList(value)])
            ];
            for (const [name, type, value] of entries) {
                const variable = target && Object.values(target.variables).find(item => item.name === name && item.type === type);
                if (!variable || variable.isCloud)
                    skipped.push(saved.isStage ? name : `${saved.name}: ${name}`);
                else
                    changes.push(() => assign(variable, value));
            }
        }
        for (const change of changes)
            change();
        return skipped;
    }
    originals() {
        const runtime = this.runtime();
        if (!runtime)
            throw new StorageError('API_UNAVAILABLE', 'The project runtime is not available.');
        return runtime.targets.filter(target => target.isOriginal);
    }
    /** Uses the other extension's own blocks, so its limits and rules keep applying. */
    structured(opcode, args, context) {
        const block = this.runtime()?.getOpcodeFunction?.(`${STRUCTURED_DATA_ID}_${opcode}`);
        if (!block) {
            throw new StorageError('STRUCTURED_DATA_UNAVAILABLE', 'Load the Structured Data extension to use structured data.');
        }
        try {
            return block(args, context);
        }
        catch (error) {
            throw new StorageError('STRUCTURED_DATA_FAILED', String(error?.message ?? error));
        }
    }
}
function findVariable(target, name, kind) {
    const variable = target.lookupVariableByNameAndType(name, kind === 'list' ? LIST : SCALAR);
    if (!variable)
        throw new StorageError('VARIABLE_NOT_FOUND', `There is no ${kind} named "${name}".`);
    return variable;
}
function assign(variable, value) {
    variable.value = value;
    // List monitors redraw only when the VM marks them as changed.
    if (variable.type === LIST)
        variable._monitorUpToDate = false;
}
function captureTarget(target) {
    const variables = Object.values(target.variables).filter(({ isCloud }) => !isCloud);
    return {
        name: target.sprite.name,
        isStage: target.isStage,
        variables: Object.fromEntries(variables.filter(({ type }) => type === SCALAR)
            .map(({ name, value }) => [name, encodeValue(value, name)])),
        lists: Object.fromEntries(variables.filter(({ type }) => type === LIST)
            .map(({ name, value }) => [name, encodeList(value, name)]))
    };
}
