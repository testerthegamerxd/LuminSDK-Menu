(function () {
	const menu = document.querySelector(".grid-main, .grid-main2");

	if (!menu) {
		throw new Error("Could not find the Wii menu container for the Lumin game catalog.");
	}

	const games = document.createElement("div");
	games.id = "games";
	menu.replaceChildren(games);

	Lumin.init({
		container: "#games",
		theme: "dark"
	});
})();
