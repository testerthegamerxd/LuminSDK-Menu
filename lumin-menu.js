(function () {
	const PAGE_SIZE = 12;
	const menu = document.querySelector(".grid-main, .grid-main2");

	if (!menu) {
		throw new Error("Could not find the Wii menu container for the Lumin game catalog.");
	}

	const status = document.createElement("p");
	status.className = "lumin-status";
	status.setAttribute("role", "status");
	status.setAttribute("aria-live", "polite");

	const grid = document.createElement("div");
	grid.className = "lumin-game-grid";

	const pagination = document.createElement("nav");
	pagination.className = "lumin-pagination";
	pagination.setAttribute("aria-label", "Game pages");
	menu.replaceChildren(status, grid, pagination);

	const params = new URLSearchParams(window.location.search);
	const path = window.location.pathname;
	const defaultPage = path.endsWith("index3.html") ? 3 : path.endsWith("index2.html") ? 2 : 1;
	const requestedPage = Number(params.get("page")) || defaultPage;
	let currentPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

	function showError(message, error) {
		console.error(message, error);
		status.textContent = message;
	}

	function renderPagination(totalPages) {
		pagination.replaceChildren();

		if (totalPages <= 1) {
			return;
		}

		const previous = document.createElement("button");
		previous.className = "lumin-page-button";
		previous.type = "button";
		previous.textContent = "Back";
		previous.disabled = currentPage === 1;
		previous.addEventListener("click", function () {
			window.location.search = "?page=" + (currentPage - 1);
		});

		const pageLabel = document.createElement("span");
		pageLabel.textContent = "Page " + currentPage + " of " + totalPages;

		const next = document.createElement("button");
		next.className = "lumin-page-button";
		next.type = "button";
		next.textContent = "Next";
		next.disabled = currentPage === totalPages;
		next.addEventListener("click", function () {
			window.location.search = "?page=" + (currentPage + 1);
		});

		pagination.append(previous, pageLabel, next);
	}

	async function playGame(game) {
		status.textContent = "Loading " + game.name + "...";

		try {
			await Lumin.loadGame(game.id);
			status.textContent = "Playing " + game.name;
		} catch (error) {
			showError("Could not load " + game.name + ".", error);
		}
	}

	async function loadPage(page) {
		status.textContent = "Loading games...";
		grid.replaceChildren();
		pagination.replaceChildren();

		try {
			const result = await Lumin.getGames({ page: page, limit: PAGE_SIZE });

			if (!result || !Array.isArray(result.games) || !Number.isInteger(result.pages)) {
				throw new Error("Lumin returned an invalid game page.");
			}

			if (result.pages > 0 && page > result.pages) {
				currentPage = result.pages;
				await loadPage(currentPage);
				return;
			}

			currentPage = page;
			const imageUrls = await Promise.all(result.games.map(async function (game) {
				try {
					return await Lumin.getImageUrl(game.image_token);
				} catch (error) {
					console.error("Could not load the thumbnail for " + game.name + ".", error);
					return "";
				}
			}));

			result.games.forEach(function (game, index) {
				const channel = document.createElement("button");
				channel.className = "grid-channel lumin-game-channel";
				channel.type = "button";
				channel.setAttribute("aria-label", "Play " + game.name);
				channel.addEventListener("click", function () {
					void playGame(game);
				});

				const image = document.createElement("img");
				image.className = "logo";
				image.src = imageUrls[index];
				image.alt = "";
				image.loading = "lazy";
				channel.appendChild(image);

				const title = document.createElement("span");
				title.className = "lumin-game-title";
				title.textContent = game.name;
				channel.appendChild(title);

				grid.appendChild(channel);
			});

			if (result.games.length === 0) {
				status.textContent = "No games were returned for this page.";
			} else {
				status.textContent = "Page " + currentPage + " of " + result.pages + " - " + result.games.length + " games";
			}

			renderPagination(result.pages);
		} catch (error) {
			showError("Could not load the Lumin game catalog.", error);
		}
	}

	async function initialize() {
		if (!window.Lumin || typeof Lumin.init !== "function") {
			showError("The Lumin SDK could not be loaded. Check your internet connection and reload.");
			return;
		}

		try {
			await Lumin.init({
				headless: true,
				onReady: function () {
					status.textContent = "Connected to Lumin.";
				},
				onError: function (error) {
					showError("Lumin reported a connection error.", error);
				}
			});
			await loadPage(currentPage);
		} catch (error) {
			showError("Could not initialize the Lumin SDK.", error);
		}
	}

	void initialize();
})();
