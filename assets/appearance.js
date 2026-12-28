// Apply the saved choice before first paint. With storage blocked, controls still work.
(() => {
    const root = document.documentElement;
    function apply(theme) {
        if (theme === "light" || theme === "dark") root.dataset.theme = theme;
        else delete root.dataset.theme;
    }
    function restore() {
        try { apply(localStorage.getItem("assay-theme")); } catch {}
        const picker = document.getElementById("theme");
        if (picker) picker.value = root.dataset.theme || "auto";
    }
    restore();
    window.addEventListener("pageshow", restore);
    document.addEventListener("DOMContentLoaded", () => {
        const picker = document.getElementById("theme");
        picker.value = root.dataset.theme || "auto";
        picker.hidden = false;
        picker.addEventListener("change", () => {
            apply(picker.value);
            try { localStorage.setItem("assay-theme", picker.value); } catch {}
        });

        const policies = document.querySelectorAll('input[name="policy"]');
        for (const radio of policies) {
            try {
                if (sessionStorage.getItem("assay-policy") === radio.id) radio.checked = true;
            } catch {}
            radio.addEventListener("change", () => {
                try { sessionStorage.setItem("assay-policy", radio.id); } catch {}
            });
        }
    });
})();

// Keep commands selectable even when clipboard access is unavailable.
document.addEventListener("DOMContentLoaded", () => {
    if (!navigator.clipboard?.writeText) return;
    for (const code of document.querySelectorAll("pre[data-action] > code")) {
        const button = document.createElement("button");
        button.textContent = "Copy command";
        button.setAttribute("aria-label", "Copy command to " + code.parentElement.dataset.action);
        button.setAttribute("aria-live", "polite");
        let reset;
        button.addEventListener("click", async () => {
            clearTimeout(reset);
            try {
                await navigator.clipboard.writeText(code.textContent);
                button.textContent = "Copied";
            } catch {
                button.textContent = "Select the text to copy";
            }
            reset = setTimeout(() => { button.textContent = "Copy command"; }, 2500);
        });
        code.parentElement.before(button);
    }
});
