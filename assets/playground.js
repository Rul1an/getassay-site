// Assay MCP preflight fixtures. See README for the offline replay.
(() => {
const cases = {"server":"9.3.0","rows":[{"input":{"policy":"list.yaml","tool":"list_directory","arguments":{"path":"."}},"sha256":"5763641d8e16134c99095ba53e59e59f34a09a7f1f495cf37b2079edd32699da","preflight":{"allowed":true,"warning":{"code":"E_TOOL_UNCONSTRAINED","reason":"Tool allowed but has no schema"},"violations":[],"suggested_fix":null}},{"input":{"policy":"list.yaml","tool":"write_file","arguments":{"path":"new.txt","content":"hello"}},"sha256":"5763641d8e16134c99095ba53e59e59f34a09a7f1f495cf37b2079edd32699da","preflight":{"allowed":false,"code":"E_TOOL_NOT_ALLOWED","reason":"Tool is not in the allowlist","violations":[],"suggested_fix":null,"contract":{"status":"deny","error_code":"E_TOOL_NOT_ALLOWED","tool":"write_file","reason":"Tool is not in allowlist"}}},{"input":{"policy":"list.yaml","tool":"write_file","arguments":{"path":"note.txt","content":"hello"}},"sha256":"5763641d8e16134c99095ba53e59e59f34a09a7f1f495cf37b2079edd32699da","preflight":{"allowed":false,"code":"E_TOOL_NOT_ALLOWED","reason":"Tool is not in the allowlist","violations":[],"suggested_fix":null,"contract":{"status":"deny","error_code":"E_TOOL_NOT_ALLOWED","tool":"write_file","reason":"Tool is not in allowlist"}}},{"input":{"policy":"wide.yaml","tool":"list_directory","arguments":{"path":"."}},"sha256":"c5cae3491999f257329f46f61193c5490b8d734045c80c44d068e36e7421caa8","preflight":{"allowed":true,"warning":{"code":"E_TOOL_UNCONSTRAINED","reason":"Tool allowed but has no schema"},"violations":[],"suggested_fix":null}},{"input":{"policy":"wide.yaml","tool":"write_file","arguments":{"path":"new.txt","content":"hello"}},"sha256":"c5cae3491999f257329f46f61193c5490b8d734045c80c44d068e36e7421caa8","preflight":{"allowed":true,"warning":{"code":"E_TOOL_UNCONSTRAINED","reason":"Tool allowed but has no schema"},"violations":[],"suggested_fix":null}},{"input":{"policy":"wide.yaml","tool":"write_file","arguments":{"path":"note.txt","content":"hello"}},"sha256":"c5cae3491999f257329f46f61193c5490b8d734045c80c44d068e36e7421caa8","preflight":{"allowed":true,"warning":{"code":"E_TOOL_UNCONSTRAINED","reason":"Tool allowed but has no schema"},"violations":[],"suggested_fix":null}},{"input":{"policy":"scope.yaml","tool":"list_directory","arguments":{"path":"."}},"sha256":"edf2e5b05d13c024f5f64a2b9860c295ebe4856e377083ef3c32fc6d12051eb1","preflight":{"allowed":true,"warning":{"code":"E_TOOL_UNCONSTRAINED","reason":"Tool allowed but has no schema"},"violations":[],"suggested_fix":null}},{"input":{"policy":"scope.yaml","tool":"write_file","arguments":{"path":"new.txt","content":"hello"}},"sha256":"edf2e5b05d13c024f5f64a2b9860c295ebe4856e377083ef3c32fc6d12051eb1","preflight":{"allowed":true,"violations":[],"suggested_fix":null}},{"input":{"policy":"scope.yaml","tool":"write_file","arguments":{"path":"note.txt","content":"hello"}},"sha256":"edf2e5b05d13c024f5f64a2b9860c295ebe4856e377083ef3c32fc6d12051eb1","preflight":{"allowed":false,"code":"E_ARG_SCHEMA","reason":"JSON Schema validation failed","violations":[{"path":"/path","message":"\"note.txt\" is not one of \"new.txt\""}],"suggested_fix":null,"contract":{"status":"deny","error_code":"E_ARG_SCHEMA","tool":"write_file","violations":[{"path":"/path","message":"\"note.txt\" is not one of \"new.txt\""}]}}},{"input":{"policy":"none.yaml","tool":"list_directory","arguments":{"path":"."}},"sha256":"819794dd3e15e530dbfbc1bcd7faf8456bb70f2ded523acb5d61960d6d0fe4fc","preflight":{"allowed":false,"code":"E_TOOL_NOT_ALLOWED","reason":"Tool is not in the allowlist","violations":[],"suggested_fix":null,"contract":{"status":"deny","error_code":"E_TOOL_NOT_ALLOWED","tool":"list_directory","reason":"Tool is not in allowlist"}}},{"input":{"policy":"none.yaml","tool":"write_file","arguments":{"path":"new.txt","content":"hello"}},"sha256":"819794dd3e15e530dbfbc1bcd7faf8456bb70f2ded523acb5d61960d6d0fe4fc","preflight":{"allowed":false,"code":"E_TOOL_NOT_ALLOWED","reason":"Tool is not in the allowlist","violations":[],"suggested_fix":null,"contract":{"status":"deny","error_code":"E_TOOL_NOT_ALLOWED","tool":"write_file","reason":"Tool is not in allowlist"}}},{"input":{"policy":"none.yaml","tool":"write_file","arguments":{"path":"note.txt","content":"hello"}},"sha256":"819794dd3e15e530dbfbc1bcd7faf8456bb70f2ded523acb5d61960d6d0fe4fc","preflight":{"allowed":false,"code":"E_TOOL_NOT_ALLOWED","reason":"Tool is not in the allowlist","violations":[],"suggested_fix":null,"contract":{"status":"deny","error_code":"E_TOOL_NOT_ALLOWED","tool":"write_file","reason":"Tool is not in allowlist"}}}]};
const policies = {"list.yaml": "version: \"2.0\"\nname: demo\ntools:\n  allow: [list_directory]\n", "none.yaml": "version: \"2.0\"\nname: demo\ntools:\n  allow: []\n", "scope.yaml": "version: \"2.0\"\nname: demo\ntools:\n  allow: [list_directory, write_file]\nschemas:\n  write_file:\n    type: object\n    required: [path]\n    properties:\n      path: {enum: [\"new.txt\"]}\n", "wide.yaml": "version: \"2.0\"\nname: demo\ntools:\n  allow: [list_directory, write_file]\n"};

    const panel = document.querySelector('#preflight');
    const actions = [...panel.querySelectorAll('input[name="action"]')];
    const output = panel.querySelector('[role="status"]');
    const example = panel.querySelector('details');
    const choice = name => panel.querySelector('input[name="' + name + '"]:checked').value;

    function render() {
        const policy = choice('rule') + '.yaml';
        let selected;
        for (const action of actions) {
            const row = cases.rows.find(({ input }) =>
                input.policy === policy && input.tool === action.dataset.tool &&
                input.arguments.path === action.value);
            const state = action.parentElement.querySelector('b');
            state.textContent = !row ? 'Unknown' : row.preflight.allowed ? 'Allowed' : 'Blocked';
            state.dataset.state = !row ? 'unknown' : row.preflight.allowed ? 'allow' : 'deny';
            if (action.checked) selected = row;
        }
        example.hidden = !selected;
        if (!selected) {
            output.textContent = 'No recorded result for this combination.';
            return;
        }

        const { input, preflight } = selected;
        const reason = preflight.warning?.code || preflight.code;
        const action = input.tool === 'list_directory' ? 'List folder' : 'Write ' + input.arguments.path;
        const explanations = {
            E_TOOL_NOT_ALLOWED: 'This policy leaves ' + input.tool + ' off the list of allowed tools.',
            E_ARG_SCHEMA: 'This rule allows writes to new.txt only. The agent asked to write note.txt.',
            E_TOOL_UNCONSTRAINED: 'This policy allows ' + input.tool + ' without checking its arguments.'
        };
        const title = document.createElement('strong');
        title.textContent = action + (preflight.allowed ? ' · Allowed' : ' · Blocked');
        const detail = explanations[reason] || (preflight.allowed && !reason
            ? 'The path matches new.txt. This rule also allows overwriting that file.'
            : 'Open the preflight result below for the full response.');
        output.replaceChildren(title, detail);
        panel.querySelector('#sample-policy').textContent = policies[policy];
        panel.querySelector('#sample-call').textContent = JSON.stringify(input, null, 2);
        panel.querySelector('#sample-answer').textContent = JSON.stringify(preflight, null, 2);
    }

    panel.addEventListener('change', render);
    window.addEventListener('pageshow', render);
    render();
    panel.hidden = false;
    document.querySelector('#recordings').open = false;
})();
