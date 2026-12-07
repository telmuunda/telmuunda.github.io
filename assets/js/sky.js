// Night-sky animation for the bands with the mark (.sky-band).
// Each page load picks one of three variants, never the same one twice in a row:
//   trails – the arcs turn at different speeds, like a long exposure of the pole
//   stars  – a twinkling star field with the odd shooting star
//   draw   – the mark draws itself in when the band scrolls into view
// Visitors who reduce motion see the finished, still mark (see portfolio.css).
(function () {
	var bands = document.querySelectorAll('.sky-band');
	if (!bands.length) return;

	var KEY = 'sky-variant';
	var variants = ['trails', 'stars', 'draw'];
	var last = null;
	try {
		last = localStorage.getItem(KEY);
	} catch (error) {
		// Storage can be blocked; any variant is fine then.
	}
	var choices = variants.filter(function (name) { return name !== last; });
	var variant = choices[Math.floor(Math.random() * choices.length)];
	try {
		localStorage.setItem(KEY, variant);
	} catch (error) {
		// Ignore: the next load just picks at random.
	}

	function addStars(band) {
		var field = document.createElement('div');
		field.className = 'sky-stars';
		field.setAttribute('aria-hidden', 'true');
		for (var i = 0; i < 42; i++) {
			var star = document.createElement('span');
			var size = Math.random() < 0.8 ? 2 : 3;
			star.className = 'star';
			star.style.left = (Math.random() * 100).toFixed(2) + '%';
			star.style.top = (Math.random() * 100).toFixed(2) + '%';
			star.style.width = star.style.height = size + 'px';
			star.style.animationDuration = (2.5 + Math.random() * 4).toFixed(2) + 's';
			star.style.animationDelay = (-Math.random() * 6).toFixed(2) + 's';
			field.appendChild(star);
		}
		for (var j = 0; j < 2; j++) {
			var meteor = document.createElement('span');
			meteor.className = 'shooting-star';
			meteor.style.top = (8 + Math.random() * 45).toFixed(1) + '%';
			meteor.style.animationDelay = (2 + j * 5.5 + Math.random() * 3).toFixed(2) + 's';
			field.appendChild(meteor);
		}
		band.insertBefore(field, band.firstChild);
	}

	function drawWhenVisible(band) {
		if (!('IntersectionObserver' in window)) {
			band.classList.add('is-visible');
			return;
		}
		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				band.classList.add('is-visible');
				observer.disconnect();
			});
		}, { threshold: 0.35 });
		observer.observe(band);
	}

	bands.forEach(function (band) {
		band.setAttribute('data-sky', variant);
		if (variant === 'stars') addStars(band);
		if (variant === 'draw') drawWhenVisible(band);
	});
})();
