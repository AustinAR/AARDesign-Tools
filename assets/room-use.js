// Explain the existing domestic allowance without deriving a structural load from a room name.
(() => {
  const host = document.getElementById("roomGuide");
  host.innerHTML = `<label>Room above<select id="use">
 <option value="living">Bedroom or living room</option>
 <option value="kitchen">Kitchen or dining room</option>
 <option value="bath">Bathroom or utility room</option>
 <option value="">Other, heavy loads or unsure</option>
 </select></label><p id="useHelp"></p>`;
  const use = document.getElementById("use");
  const guidance = {
    living:
      "Ordinary use in a private home. The floor level alone does not change the allowance.",
    kitchen:
      "Include tiles and fixed finishes in the floor weight. Heavy islands and stone worktops need a separate local check.",
    bath: "Include tiles and backing in the floor weight. A filled bath or heavy appliance needs a separate local check.",
  };
  function explain() {
    const custom =
      document.getElementById("floorType")?.value === "custom" ||
      document.getElementById("room")?.value === "Custom · domestic";
    document.getElementById("useHelp").textContent = use.value
      ? guidance[use.value] +
        (custom
          ? " Use the verified loading for this floor."
          : " The domestic example already includes 1.50 kN/m² for people and furniture. Do not add it again.")
      : "Check the actual use and any concentrated loads with a structural engineer.";
  }
  document.addEventListener("input", explain);
  explain();
})();
