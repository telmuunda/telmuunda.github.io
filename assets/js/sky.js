// Night-sky animations for the bands with the mark (.sky-band).
// Each page load picks one of three variants, never the same one twice in a row:
//   stars          – a twinkling star field with the odd shooting star
//   trails         – a long exposure: star trails streak around the pole and build up
//   constellations – the Big Dipper and Cassiopeia draw themselves in, with labels
// Visitors who reduce motion see the finished, still picture (see portfolio.css).
(function () {
	var bands = document.querySelectorAll('.sky-band');
	if (!bands.length) return;

	var SVG = 'http://www.w3.org/2000/svg';
	var KEY = 'sky-variant';
	var variants = ['stars', 'trails', 'constellations'];
	var last = null;
	try {
		last = localStorage.getItem(KEY);
	} catch (error) {
		// Storage can be blocked; any variant is fine then.
	}
	var choices = variants.filter(function (name) { return name !== last; });
	var variant = choices[Math.floor(Math.random() * choices.length)];
	// Preview a variant on purpose with ?sky=stars, ?sky=trails or ?sky=constellations
	var requested = new URLSearchParams(window.location.search).get('sky');
	if (variants.indexOf(requested) !== -1) variant = requested;
	try {
		localStorage.setItem(KEY, variant);
	} catch (error) {
		// Ignore: the next load just picks at random.
	}

	function layer(band) {
		var field = document.createElement('div');
		field.className = 'sky-stars';
		field.setAttribute('aria-hidden', 'true');
		band.insertBefore(field, band.firstChild);
		return field;
	}

	function svgElement(name, attributes) {
		var element = document.createElementNS(SVG, name);
		Object.keys(attributes).forEach(function (key) {
			element.setAttribute(key, attributes[key]);
		});
		return element;
	}

	function canvas(field, align) {
		var svg = svgElement('svg', { viewBox: '0 0 1000 420', preserveAspectRatio: align + ' slice' });
		svg.setAttribute('class', 'sky-art');
		field.appendChild(svg);
		return svg;
	}

	// Variant 1: twinkling stars and shooting stars
	function addStars(band) {
		var field = layer(band);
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
	}

	// Variant 2: star trails around a pole behind the mark, building up like a long exposure
	function addTrails(band) {
		var field = layer(band);
		var svg = canvas(field, 'xMidYMid');
		// Draw in the band's own pixels, with the pole on the mark's red dot
		var box = band.getBoundingClientRect();
		var dot = band.querySelector('.mark-dot');
		var dotBox = dot ? dot.getBoundingClientRect() : null;
		var width = Math.max(1, Math.round(box.width));
		var height = Math.max(1, Math.round(box.height));
		var cx = dotBox ? dotBox.left + dotBox.width / 2 - box.left : width * 0.85;
		var cy = dotBox ? dotBox.top + dotBox.height / 2 - box.top : height / 2;
		svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
		var reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
		var group = svgElement('g', { class: 'trail-field' });
		group.style.transformOrigin = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
		for (var i = 0; i < 150; i++) {
			var radius = 70 + Math.pow(Math.random(), 1.15) * reach;
			var start = Math.random() * 360;
			var sweep = 25 + Math.random() * 75;
			var a1 = start * Math.PI / 180;
			var a2 = (start + sweep) * Math.PI / 180;
			var d = 'M' + (cx + radius * Math.cos(a1)).toFixed(1) + ' ' + (cy + radius * Math.sin(a1)).toFixed(1) +
				'A' + radius.toFixed(1) + ' ' + radius.toFixed(1) + ' 0 0 1 ' +
				(cx + radius * Math.cos(a2)).toFixed(1) + ' ' + (cy + radius * Math.sin(a2)).toFixed(1);
			var trail = svgElement('path', { d: d, pathLength: 1, class: 'trail' });
			trail.style.strokeOpacity = (0.18 + Math.random() * 0.5).toFixed(2);
			trail.style.strokeWidth = (Math.random() < 0.85 ? 1 : 2) + 'px';
			trail.style.animationDelay = (Math.random() * 2.4).toFixed(2) + 's';
			group.appendChild(trail);
		}
		svg.appendChild(group);
	}

	// Variant 3: constellations, projected from the stars' real positions
	var CONSTELLATIONS = [
		{
			name: 'Ursa Major',
			stars: [[440, 212], [507, 153], [565, 149], [634, 139], [677, 180], [766, 127], [744, 60]],
			lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
			label: [762, 64],
		},
		{
			name: 'Cassiopeia',
			stars: [[729, 323], [684, 360], [657, 312], [615, 316], [581, 270]],
			lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
			label: [604, 262],
		},
	];

	function addConstellations(band) {
		var svg = canvas(layer(band), 'xMidYMid');
		var order = 0;
		CONSTELLATIONS.forEach(function (constellation, index) {
			var group = svgElement('g', { class: 'constellation' });
			constellation.lines.forEach(function (pair, lineIndex) {
				var a = constellation.stars[pair[0]];
				var b = constellation.stars[pair[1]];
				var line = svgElement('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], pathLength: 1, class: 'figure-line' });
				line.style.animationDelay = (1.1 + index * 1.6 + lineIndex * 0.22).toFixed(2) + 's';
				group.appendChild(line);
			});
			constellation.stars.forEach(function (point) {
				var star = svgElement('circle', { cx: point[0], cy: point[1], r: 4, class: 'figure-star' });
				star.style.animationDelay = (order++ * 0.12).toFixed(2) + 's';
				group.appendChild(star);
			});
			var label = svgElement('text', { x: constellation.label[0], y: constellation.label[1], class: 'figure-label' });
			label.textContent = constellation.name;
			label.style.animationDelay = (2.4 + index * 1.6).toFixed(2) + 's';
			group.appendChild(label);
			svg.appendChild(group);
		});
	}

	// Play the animation when at least 30% of the band is on screen, and reset it once the
	// band has left the screen completely, so it plays again from the start every time it returns.
	function playWhenVisible(band) {
		if (!('IntersectionObserver' in window)) {
			band.classList.add('is-visible');
			return;
		}
		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.intersectionRatio >= 0.3) {
					band.classList.add('is-visible');
				} else if (!entry.isIntersecting) {
					band.classList.remove('is-visible');
				}
			});
		}, { threshold: [0, 0.3] });
		observer.observe(band);
	}

	bands.forEach(function (band) {
		band.setAttribute('data-sky', variant);
		if (variant === 'stars') addStars(band);
		if (variant === 'trails') addTrails(band);
		if (variant === 'constellations') addConstellations(band);
		playWhenVisible(band);
	});
})();
