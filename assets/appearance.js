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
