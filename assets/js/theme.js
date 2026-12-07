// Light/dark theme: uses the visitor's saved choice, otherwise the system setting.
// Load it as the first element inside <body> so the theme is set before the page paints.
(function () {
	var KEY = 'theme';
	var body = document.body;
	var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

	function readSaved() {
		try {
			var value = localStorage.getItem(KEY);
			return value === 'light' || value === 'dark' ? value : null;
		} catch (error) {
			return null;
		}
	}

	function apply(theme) {
		body.classList.toggle('light-mode', theme === 'light');
		body.classList.toggle('dark-mode', theme === 'dark');
	}

	var theme = readSaved() || (systemDark.matches ? 'dark' : 'light');
	apply(theme);

	// Follow system changes until the visitor picks a theme themselves.
	systemDark.addEventListener('change', function (event) {
		if (readSaved()) return;
		theme = event.matches ? 'dark' : 'light';
		apply(theme);
	});

	function connectToggle() {
		var button = document.getElementById('themeToggle');
		if (!button) return;
		button.addEventListener('click', function () {
			theme = theme === 'light' ? 'dark' : 'light';
			apply(theme);
			try {
				localStorage.setItem(KEY, theme);
			} catch (error) {
				// Storage can be blocked; the toggle still works for this page.
			}
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', connectToggle);
	} else {
		connectToggle();
	}
})();
