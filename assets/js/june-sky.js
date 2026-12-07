// Fixed night sky behind the biography, shown in Night mode only.
// The stars are where they really were from Ulaanbaatar (47.9° N, 106.9° E)
// at 23:30 on 18 June 2026, looking north: Polaris sits 48° up, in the middle.
// Positions were computed once from a bright-star catalogue and never change.
// Each entry: [x, y, magnitude]. x spans azimuth 260°–100° (west, north, east);
// y runs from the zenith (0) to the horizon (1).
(function () {
	var STARS = [
		[0.9941, 0.2822, 0.03],
		[0.4554, 0.949, 0.08],
		[0.8431, 0.4755, 1.25],
		[0.1057, 0.9325, 1.35],
		[0.2215, 0.363, 1.77],
		[0.2936, 0.5002, 1.79],
		[0.5493, 0.9038, 1.79],
		[0.1399, 0.2867, 1.86],
		[0.4174, 0.9429, 1.9],
		[0.5026, 0.4748, 1.98],
		[0.7615, 0.9324, 2.06],
		[0.433, 0.3129, 2.07],
		[0.6894, 0.9529, 2.07],
		[0.1226, 0.8473, 2.08],
		[0.6272, 0.939, 2.1],
		[0.0221, 0.7249, 2.14],
		[0.8391, 0.1681, 2.23],
		[0.8883, 0.4685, 2.23],
		[0.651, 0.7286, 2.24],
		[0.2066, 0.3175, 2.27],
		[0.6592, 0.6765, 2.28],
		[0.2601, 0.5264, 2.37],
		[0.9545, 0.8425, 2.39],
		[0.8198, 0.8389, 2.42],
		[0.2216, 0.4623, 2.44],
		[0.708, 0.4627, 2.45],
		[0.6278, 0.7056, 2.47],
		[0.906, 0.5517, 2.48],
		[0.8628, 0.9466, 2.49],
		[0.0774, 0.7428, 2.56],
		[0.6128, 0.7321, 2.68],
		[0.4969, 0.1511, 2.73],
		[0.8056, 0.1256, 2.79],
		[0.8783, 0.3764, 2.87],
		[0.0773, 0.4286, 2.89],
		[0.5605, 0.8572, 2.93],
		[0.829, 0.7868, 2.94],
		[0.441, 0.2783, 3.0],
		[0.1886, 0.5805, 3.01],
		[0.5356, 0.9317, 3.01],
		[0.2053, 0.6773, 3.05],
		[0.6587, 0.32, 3.07],
		[0.2878, 0.7465, 3.14],
		[0.281, 0.6753, 3.17],
		[0.5701, 0.2078, 3.17],
		[0.5803, 0.5245, 3.21],
		[0.9021, 0.6268, 3.21],
		[0.6472, 0.4559, 3.23],
		[0.729, 0.9599, 3.27],
		[0.3339, 0.1574, 3.29],
		[0.2395, 0.4187, 3.31],
		[0.7199, 0.5471, 3.35],
		[0.3527, 0.6742, 3.36],
		[0.5874, 0.717, 3.37],
		[0.2151, 0.6755, 3.45],
		[0.6594, 0.5493, 3.52],
		[0.5891, 0.3113, 3.55],
		[0.3195, 0.2782, 3.65],
		[0.186, 0.5018, 3.69],
		[0.7397, 0.1784, 3.75],
		[0.9941, 0.674, 3.77],
		[0.3058, 0.6021, 3.8],
		[0.3426, 0.4487, 3.84],
		[0.3464, 0.3886, 3.87]
	];
	var SKY_ASPECT = 200 / 90; // degrees of azimuth across, degrees of altitude down

	var about = document.getElementById('about');
	if (!about) return;

	var sky = document.createElement('div');
	sky.className = 'about-sky';
	sky.setAttribute('aria-hidden', 'true');
	// Lay the sky out behind the page here rather than only in the stylesheet, so it can
	// never push the page down, even if a browser still has an older stylesheet cached.
	sky.style.cssText = 'position:absolute;top:0;left:0;width:100%;overflow:hidden;pointer-events:none;z-index:-1;';

	// Night mode only: follow the theme toggle
	function showForTheme() {
		sky.style.display = document.body.classList.contains('dark-mode') ? 'block' : 'none';
	}
	new MutationObserver(showForTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });

	var dots = STARS.map(function (entry, index) {
		var magnitude = entry[2];
		var star = document.createElement('span');
		var size = magnitude < 0.5 ? 5.5 : magnitude < 1.5 ? 4.5 : magnitude < 2.3 ? 3.5 : magnitude < 3 ? 2.8 : 2.2;
		star.className = 'star';
		star.style.position = 'absolute';
		star.style.borderRadius = '50%';
		star.style.background = '#f5f6f8';
		star.style.width = star.style.height = size + 'px';
		star.style.setProperty('--peak', (magnitude < 1.5 ? 1 : magnitude < 2.5 ? 0.9 : 0.75).toString());
		// Fixed, varied twinkle timing (derived from the index, so every visit looks the same)
		star.style.animationDuration = (3 + (index * 37 % 40) / 10).toFixed(1) + 's';
		star.style.animationDelay = (-(index * 53 % 60) / 10).toFixed(1) + 's';
		sky.appendChild(star);
		return star;
	});

	[18, 42].forEach(function (top, index) {
		var meteor = document.createElement('span');
		meteor.className = 'shooting-star';
		meteor.style.top = top + '%';
		meteor.style.animationDelay = (3 + index * 6) + 's';
		meteor.style.animationDuration = '13s';
		sky.appendChild(meteor);
	});

	document.body.insertBefore(sky, document.body.firstChild);

	// Cover the page from the top down to the end of the biography, and fit the
	// panorama like a photo with object-fit: cover, so star patterns keep their shape.
	function layout() {
		var height = about.getBoundingClientRect().bottom + window.scrollY + 24;
		var width = document.body.clientWidth;
		sky.style.height = height + 'px';
		var drawWidth = Math.max(width, height * SKY_ASPECT);
		var drawHeight = drawWidth / SKY_ASPECT;
		var offsetX = (width - drawWidth) / 2;
		var offsetY = height - drawHeight;
		STARS.forEach(function (entry, index) {
			dots[index].style.left = (offsetX + entry[0] * drawWidth).toFixed(1) + 'px';
			dots[index].style.top = (offsetY + entry[1] * drawHeight).toFixed(1) + 'px';
		});
	}

	showForTheme();
	layout();
	window.addEventListener('resize', layout);
	window.addEventListener('load', layout);
})();
