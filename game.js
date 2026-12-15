"use strict";

/* =========================================================
   MARCIN WORLD v0.1.0
   Izometryczna symulacja farmy
   ========================================================= */

const canvas = document.getElementById("worldCanvas");
const ctx = canvas.getContext("2d");

const $ = (id) => document.getElementById(id);

const SAVE_KEY = "marcin_world_save_v010";

const game = {
  coins: 150,
  feed: 30,
  water: 30,
  eggs: 0,
  level: 1,
  xp: 0,
  day: 1,
  hour: 8,
  minute: 0,
  seasonIndex: 0,
  weather: "Słonecznie",
  temperature: 22,
  speed: 1,
  zoom: 1,
  selectedChicken: null,
  selectedBuilding: null,
  tool: "select",
  paused: false,
  sound: true,
  nextChickenId: 4,
  nextBuildingId: 2,
  chickens: [
    {
      id: 1,
      name: "Kokoszka",
      breed: "Nioska domowa",
      emoji: "🐔",
      age: 120,
      sex: "Samica",
      hunger: 90,
      thirst: 90,
      happiness: 95,
      health: 100,
      eggs: 0,
      eggProgress: 0,
      x: 470,
      y: 340,
      color: "#e9c78e"
    },
    {
      id: 2,
      name: "Pimpek",
      breed: "Silkie",
      emoji: "🐓",
      age: 85,
      sex: "Samiec",
      hunger: 85,
      thirst: 95,
      happiness: 100,
      health: 100,
      eggs: 0,
      eggProgress: 0,
      x: 550,
      y: 380,
      color: "#f0e5d1"
    },
    {
      id: 3,
      name: "Pusia",
      breed: "Cochin",
      emoji: "🐤",
      age: 45,
      sex: "Samica",
      hunger: 95,
      thirst: 90,
      happiness: 100,
      health: 100,
      eggs: 0,
      eggProgress: 0,
      x: 400,
      y: 410,
      color: "#f2d879"
    }
  ],
  buildings: [
    {
      id: 1,
      type: "coop",
      name: "Kurnik",
      emoji: "🏠",
      x: 500,
      y: 245
    }
  ],
  decorations: [],
  map: {
    width: 1000,
    height: 700
  }
};

const seasons = [
  "🌱 Wiosna",
  "☀️ Lato",
  "🍂 Jesień",
  "❄️ Zima"
];

const weatherTypes = [
  { name: "Słonecznie", icon: "☀️", temp: 22 },
  { name: "Pochmurno", icon: "☁️", temp: 17 },
  { name: "Deszczowo", icon: "🌧️", temp: 14 },
  { name: "Upalnie", icon: "🌞", temp: 29 },
  { name: "Wietrznie", icon: "🌬️", temp: 12 }
];

const buildingTypes = {
  coop: {
    name: "Kurnik",
    emoji: "🏠",
    price: 80,
    description: "Miejsce odpoczynku i schronienia kur."
  },
  feeder: {
    name: "Karmnik",
    emoji: "🌾",
    price: 35,
    description: "Poprawia dostęp do pożywienia."
  },
  waterer: {
    name: "Poidło",
    emoji: "💧",
    price: 30,
    description: "Zapewnia łatwy dostęp do wody."
  },
  fence: {
    name: "Ogrodzenie",
    emoji: "🪵",
    price: 20,
    description: "Element zagospodarowania wybiegu."
  },
  garden: {
    name: "Ogródek",
    emoji: "🥕",
    price: 45,
    description: "Mały ogródek przy gospodarstwie."
  },
  barn: {
    name: "Stodoła",
    emoji: "🏚️",
    price: 120,
    description: "Dodatkowe miejsce na zapasy."
  }
};

let animationFrame = null;
let lastTick = Date.now();
let lastRender = 0;
let movingChicken = null;
let pointerStart = null;

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function logEvent(message) {
  const log = $("eventLog");
  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.textContent = message;
  log.prepend(entry);

  while (log.children.length > 12) {
    log.removeChild(log.lastChild);
  }
}

function toast(message) {
  const container = $("toastContainer");
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  container.appendChild(item);

  setTimeout(() => item.remove(), 2800);
}

function addXP(amount) {
  game.xp += amount;

  while (game.xp >= game.level * 100) {
    game.xp -= game.level * 100;
    game.level++;
    game.coins += 50;

    toast(`🎉 Nowy poziom farmy: ${game.level}! +50 monet`);
    logEvent(`⭐ Farma osiągnęła poziom ${game.level}.`);
  }

  updateUI();
}

function averageMood() {
  if (!game.chickens.length) return 0;

  const total = game.chickens.reduce((sum, chicken) => {
    return sum + chicken.happiness;
  }, 0);

  return Math.round(total / game.chickens.length);
}

function updateUI() {
  $("coins").textContent = game.coins;
  $("feed").textContent = game.feed;
  $("water").textContent = game.water;
  $("eggs").textContent = game.eggs;
  $("level").textContent = game.level;

  $("xpBar").style.width =
    `${(game.xp / (game.level * 100)) * 100}%`;

  $("xpText").textContent =
    `${game.xp} / ${game.level * 100} XP`;

  $("chickenCount").textContent = game.chickens.length;
  $("buildingCount").textContent = game.buildings.length;
  $("averageMood").textContent = `${averageMood()}%`;

  $("day").textContent = `Dzień ${game.day}`;
  $("season").textContent = seasons[game.seasonIndex];

  const hours = String(Math.floor(game.hour)).padStart(2, "0");
  const minutes = String(game.minute).padStart(2, "0");

  $("clock").textContent = `${hours}:${minutes}`;

  const weather = weatherTypes.find(w => w.name === game.weather)
    || weatherTypes[0];

  $("weatherIcon").textContent = weather.icon;
  $("weatherName").textContent = weather.name;
  $("temperature").textContent = `${game.temperature}°C`;

  renderChickenList();
  renderSelected();
}

function renderChickenList() {
  const container = $("chickenList");
  container.replaceChildren();

  game.chickens.forEach(chicken => {
    const button = document.createElement("button");
    button.className = "chicken-card";

    if (game.selectedChicken === chicken.id) {
      button.classList.add("selected");
    }

    const avatar = document.createElement("span");
    avatar.className = "chicken-avatar";
    avatar.textContent = chicken.emoji;

    const info = document.createElement("span");
    info.className = "chicken-info";

    const name = document.createElement("strong");
    name.textContent = chicken.name;

    const breed = document.createElement("small");
    breed.textContent = chicken.breed;

    info.append(name, breed);

    const health = document.createElement("span");
    health.className = "mini-health";

    const healthBar = document.createElement("span");
    healthBar.style.width = `${chicken.health}%`;
    health.appendChild(healthBar);

    button.append(avatar, info, health);

    button.addEventListener("click", () => {
      selectChicken(chicken.id);
    });

    container.appendChild(button);
  });
}

function renderSelected() {
  const container = $("selectedContent");
  container.replaceChildren();

  const chicken = game.chickens.find(c => c.id === game.selectedChicken);

  if (!chicken) {
    const empty = document.createElement("div");
    empty.className = "empty-selection";

    const icon = document.createElement("div");
    icon.textContent = "🐔";

    const title = document.createElement("strong");
    title.textContent = "Wybierz mieszkańca farmy";

    const description = document.createElement("p");
    description.textContent =
      "Kliknij kurczaka na mapie albo na liście stada.";

    empty.append(icon, title, description);
    container.appendChild(empty);
    return;
  }

  const detail = document.createElement("div");
  detail.className = "chicken-detail";

  const avatar = document.createElement("div");
  avatar.className = "detail-avatar";
  avatar.textContent = chicken.emoji;

  const name = document.createElement("h3");
  name.textContent = chicken.name;

  const breed = document.createElement("div");
  breed.className = "breed";
  breed.textContent =
    `${chicken.breed} • ${chicken.sex} • ${chicken.age} dni`;

  detail.append(avatar, name, breed);

  const needs = [
    ["🌾 Głód", chicken.hunger],
    ["💧 Pragnienie", chicken.thirst],
    ["😊 Szczęście", chicken.happiness],
    ["❤️ Zdrowie", chicken.health]
  ];

  needs.forEach(([label, value]) => {
    const row = document.createElement("div");
    row.className = "need-row";

    const labelElement = document.createElement("span");
    labelElement.textContent = label;

    const track = document.createElement("div");
    track.className = "need-track";

    const bar = document.createElement("span");
    bar.style.width = `${value}%`;

    if (value < 30) {
      bar.style.background = "var(--red)";
    } else if (value < 60) {
      bar.style.background = "var(--gold)";
    }

    track.appendChild(bar);

    const number = document.createElement("span");
    number.className = "need-number";
    number.textContent = `${Math.round(value)}%`;

    row.append(labelElement, track, number);
    detail.appendChild(row);
  });

  const eggInfo = document.createElement("div");
  eggInfo.className = "breed";
  eggInfo.textContent = `🥚 Jajka gotowe: ${chicken.eggs}`;

  detail.appendChild(eggInfo);

  const actions = document.createElement("div");
  actions.className = "detail-actions";

  const feedButton = document.createElement("button");
  feedButton.textContent = "🌾 Nakarm";
  feedButton.addEventListener("click", () => feedChicken(chicken.id));

  const waterButton = document.createElement("button");
  waterButton.textContent = "💧 Napój";
  waterButton.addEventListener("click", () => waterChicken(chicken.id));

  const renameButton = document.createElement("button");
  renameButton.textContent = "✏️ Zmień imię";
  renameButton.addEventListener("click", () => renameChicken(chicken.id));

  const removeButton = document.createElement("button");
  removeButton.textContent = "📋 Informacje";
  removeButton.addEventListener("click", () => showChickenInfo(chicken.id));

  actions.append(feedButton, waterButton, renameButton, removeButton);
  detail.appendChild(actions);

  container.appendChild(detail);
}

function selectChicken(id) {
  game.selectedChicken = id;
  game.selectedBuilding = null;
  renderSelected();
  renderChickenList();
  drawWorld();

  const chicken = game.chickens.find(c => c.id === id);
  if (chicken) {
    $("worldHint").textContent = `${chicken.emoji} ${chicken.name} — wybrany mieszkaniec farmy`;
  }
}

function feedChicken(id) {
  const chicken = game.chickens.find(c => c.id === id);

  if (!chicken) return;

  if (game.feed < 1) {
    toast("Nie masz paszy. Odwiedź sklep!");
    return;
  }

  if (chicken.hunger >= 100) {
    toast(`${chicken.name} nie jest głodny.`);
    return;
  }

  game.feed--;
  chicken.hunger = clamp(chicken.hunger + 40);
  chicken.happiness = clamp(chicken.happiness + 5);

  toast(`🌾 ${chicken.name} dostał jedzenie.`);
  logEvent(`${chicken.name} został nakarmiony.`);
  addXP(2);
  updateUI();
}

function waterChicken(id) {
  const chicken = game.chickens.find(c => c.id === id);

  if (!chicken) return;

  if (game.water < 1) {
    toast("Brakuje wody. Uzupełnij zapasy w sklepie!");
    return;
  }

  if (chicken.thirst >= 100) {
    toast(`${chicken.name} nie jest spragniony.`);
    return;
  }

  game.water--;
  chicken.thirst = clamp(chicken.thirst + 45);
  chicken.happiness = clamp(chicken.happiness + 4);

  toast(`💧 ${chicken.name} dostał wodę.`);
  logEvent(`${chicken.name} napił się wody.`);
  addXP(2);
  updateUI();
}

function feedAll() {
  if (!game.chickens.length) {
    toast("Nie masz jeszcze kurczaków.");
    return;
  }

  const hungry = game.chickens.filter(c => c.hunger < 100);
  const needed = hungry.length;

  if (needed === 0) {
    toast("Całe stado jest najedzone.");
    return;
  }

  if (game.feed < needed) {
    toast(`Potrzebujesz ${needed} porcji paszy.`);
    return;
  }

  hungry.forEach(chicken => {
    chicken.hunger = clamp(chicken.hunger + 40);
    chicken.happiness = clamp(chicken.happiness + 5);
  });

  game.feed -= needed;

  toast(`🌾 Nakarmiono ${needed} kurczaków.`);
  logEvent("🌾 Całe głodne stado otrzymało paszę.");
  addXP(needed * 2);
  updateUI();
}

function waterAll() {
  const thirsty = game.chickens.filter(c => c.thirst < 100);
  const needed = thirsty.length;

  if (needed === 0) {
    toast("Całe stado jest napojone.");
    return;
  }

  if (game.water < needed) {
    toast(`Potrzebujesz ${needed} porcji wody.`);
    return;
  }

  thirsty.forEach(chicken => {
    chicken.thirst = clamp(chicken.thirst + 45);
    chicken.happiness = clamp(chicken.happiness + 4);
  });

  game.water -= needed;

  toast(`💧 Napojono ${needed} kurczaków.`);
  logEvent("💧 Całe stado otrzymało wodę.");
  addXP(needed * 2);
  updateUI();
}

function collectEggs() {
  let collected = 0;

  game.chickens.forEach(chicken => {
    collected += chicken.eggs;
    chicken.eggs = 0;
  });

  if (collected === 0) {
    toast("Nie ma jeszcze jajek do zebrania.");
    return;
  }

  game.eggs += collected;

  toast(`🥚 Zebrano ${collected} jajek!`);
  logEvent(`🥚 Zebrano ${collected} jajek ze stada.`);
  addXP(collected * 3);
  updateUI();
}

function addChicken() {
  const price = 60;

  if (game.coins < price) {
    toast("Potrzebujesz 60 monet na nowego kurczaka.");
    return;
  }

  const names = [
    "Kropka", "Kluska", "Bąbel", "Fasolka",
    "Piórko", "Pestka", "Bułka", "Karmel",
    "Cynamon", "Puszek", "Kulka", "Groszek"
  ];

  const breeds = [
    "Nioska domowa", "Silkie", "Cochin", "Leghorn"
  ];

  const chicken = {
    id: game.nextChickenId++,
    name: names[random(0, names.length - 1)],
    breed: breeds[random(0, breeds.length - 1)],
    emoji: ["🐔", "🐓", "🐤"][random(0, 2)],
    age: random(15, 100),
    sex: Math.random() > 0.25 ? "Samica" : "Samiec",
    hunger: 85,
    thirst: 90,
    happiness: 90,
    health: 100,
    eggs: 0,
    eggProgress: 0,
    x: random(350, 650),
    y: random(350, 480),
    color: "#e6c58e"
  };

  game.coins -= price;
  game.chickens.push(chicken);

  selectChicken(chicken.id);
  toast(`🐣 Na farmie pojawił się ${chicken.name}!`);
  logEvent(`🐣 Do stada dołączył ${chicken.name}.`);
  addXP(10);
  updateUI();
}

function renameChicken(id) {
  const chicken = game.chickens.find(c => c.id === id);
  if (!chicken) return;

  openModal("Zmień imię kurczaka", `
    <p class="modal-note">Jak ma nazywać się ${escapeHTML(chicken.name)}?</p>
    <input class="name-input" id="newChickenName" maxlength="20"
      value="${escapeHTML(chicken.name)}" placeholder="Nowe imię">
    <button class="modal-primary" id="confirmRename">Zapisz imię</button>
  `);

  $("confirmRename").addEventListener("click", () => {
    const value = $("newChickenName").value.trim();

    if (!value) {
      toast("Wpisz imię.");
      return;
    }

    chicken.name = value;
    closeModal();
    updateUI();
    toast(`✏️ Kurczak ma teraz na imię ${value}.`);
    logEvent(`✏️ Zmieniono imię kurczaka na ${value}.`);
  });
}

function showChickenInfo(id) {
  const chicken = game.chickens.find(c => c.id === id);
  if (!chicken) return;

  openModal(`Informacje: ${chicken.name}`, `
    <div class="modal-note">
      <p><strong>Rasa:</strong> ${escapeHTML(chicken.breed)}</p>
      <p><strong>Płeć:</strong> ${escapeHTML(chicken.sex)}</p>
      <p><strong>Wiek:</strong> ${chicken.age} dni</p>
      <p><strong>Zdrowie:</strong> ${Math.round(chicken.health)}%</p>
      <p><strong>Dobrostan:</strong> ${Math.round(chicken.happiness)}%</p>
      <p><strong>Zebrane jajka:</strong> ${chicken.eggs}</p>
    </div>
    <p class="modal-note">Każdy kurczak ma własne potrzeby i rozwija się niezależnie od pozostałych.</p>
  `);
}

/* ---------------------- SKLEP ---------------------- */

function openShop() {
  const items = [
    {
      id: "feed",
      name: "Pasza dla kur",
      icon: "🌾",
      amount: 20,
      price: 15,
      description: "20 porcji pożywienia."
    },
    {
      id: "water",
      name: "Zapas wody",
      icon: "💧",
      amount: 20,
      price: 10,
      description: "20 porcji czystej wody."
    },
    {
      id: "feedBig",
      name: "Duży worek paszy",
      icon: "🧺",
      amount: 60,
      price: 40,
      description: "60 porcji pożywienia."
    },
    {
      id: "waterBig",
      name: "Duży zbiornik wody",
      icon: "🪣",
      amount: 60,
      price: 30,
      description: "60 porcji wody."
    }
  ];

  openModal("🛒 Sklep gospodarstwa", `
    <p class="modal-note">Kupuj zapasy potrzebne do prowadzenia farmy.</p>
    <div class="shop-grid">
      ${items.map(item => `
        <div class="shop-item">
          <div class="item-icon">${item.icon}</div>
          <strong>${item.name}</strong>
          <p>${item.description}</p>
          <button data-buy="${item.id}">
            Kup • ${item.price} 🪙
          </button>
        </div>
      `).join("")}
    </div>
  `);

  $("modalContent").querySelectorAll("[data-buy]").forEach(button => {
    button.addEventListener("click", () => {
      const item = items.find(i => i.id === button.dataset.buy);
      if (!item) return;

      if (game.coins < item.price) {
        toast("Nie masz wystarczającej liczby monet.");
        return;
      }

      game.coins -= item.price;

      if (item.id.startsWith("feed")) {
        game.feed += item.amount;
      } else {
        game.water += item.amount;
      }

      toast(`Kupiono: ${item.name}.`);
      logEvent(`🛒 Zakupiono ${item.name}.`);
      updateUI();
    });
  });
}

/* ---------------------- SPRZEDAŻ ---------------------- */

function openMarket() {
  openModal("💰 Rynek gospodarstwa", `
    <p class="modal-note">Sprzedaj produkty zebrane na farmie.</p>
    <div class="shop-grid">
      <div class="shop-item">
        <div class="item-icon">🥚</div>
        <strong>Jajka</strong>
        <p>Sprzedaj wszystkie zebrane jajka. Cena: 5 monet za sztukę.</p>
        <button id="sellEggs">Sprzedaj jajka</button>
      </div>
      <div class="shop-item">
        <div class="item-icon">🌾</div>
        <strong>Zapasy paszy</strong>
        <p>Sprzedaj 10 porcji paszy za 5 monet.</p>
        <button id="sellFeed">Sprzedaj paszę</button>
      </div>
    </div>
  `);

  $("sellEggs").addEventListener("click", () => {
    if (game.eggs < 1) {
      toast("Nie masz jajek na sprzedaż.");
      return;
    }

    const amount = game.eggs;
    const profit = amount * 5;

    game.eggs = 0;
    game.coins += profit;

    toast(`Sprzedano ${amount} jajek za ${profit} monet.`);
    logEvent(`💰 Sprzedano ${amount} jajek.`);
    addXP(amount * 2);
    updateUI();
  });

  $("sellFeed").addEventListener("click", () => {
    if (game.feed < 10) {
      toast("Potrzebujesz co najmniej 10 porcji paszy.");
      return;
    }

    game.feed -= 10;
    game.coins += 5;

    toast("Sprzedano 10 porcji paszy.");
    updateUI();
  });
}

/* ---------------------- BUDOWANIE ---------------------- */

function openBuildMenu() {
  openModal("🔨 Rozbudowa gospodarstwa", `
    <p class="modal-note">
      Wybierz obiekt, który chcesz postawić. Po zakupie kliknij miejsce na mapie.
    </p>
    <div class="build-grid">
      ${Object.entries(buildingTypes).map(([id, item]) => `
        <div class="build-item">
          <div class="item-icon">${item.emoji}</div>
          <strong>${item.name}</strong>
          <p>${item.description}</p>
          <button data-build="${id}">
            Wybierz • ${item.price} 🪙
          </button>
        </div>
      `).join("")}
    </div>
  `);

  $("modalContent").querySelectorAll("[data-build]").forEach(button => {
    button.addEventListener("click", () => {
      const type = button.dataset.build;
      const item = buildingTypes[type];

      if (game.coins < item.price) {
        toast("Nie masz wystarczającej liczby monet.");
        return;
      }

      closeModal();
      game.tool = `build:${type}`;
      game.selectedChicken = null;
      game.selectedBuilding = null;

      document.querySelectorAll(".tool-button").forEach(b => {
        b.classList.remove("active");
      });

      $("worldHint").textContent =
        `🔨 Kliknij miejsce na mapie, aby postawić: ${item.name}.`;

      drawWorld();
      toast(`Wybrano: ${item.name}. Kliknij mapę.`);
    });
  });
}

function placeBuilding(type, x, y) {
  const item = buildingTypes[type];

  if (!item) return;

  if (game.coins < item.price) {
    toast("Nie masz wystarczającej liczby monet.");
    return;
  }

  game.coins -= item.price;

  const building = {
    id: game.nextBuildingId++,
    type,
    name: item.name,
    emoji: item.emoji,
    x,
    y
  };

  game.buildings.push(building);
  game.tool = "select";

  toast(`🏗️ Postawiono: ${item.name}.`);
  logEvent(`🏗️ Zbudowano: ${item.name}.`);
  addXP(15);
  updateUI();
  drawWorld();
}

/* ---------------------- CZAS I SYMULACJA ---------------------- */

function gameTick() {
  if (game.speed === 0) return;

  const multiplier = game.speed;

  game.minute += 10 * multiplier;

  while (game.minute >= 60) {
    game.minute -= 60;
    game.hour++;
  }

  while (game.hour >= 24) {
    game.hour -= 24;
    game.day++;

    if (game.day % 8 === 0) {
      game.seasonIndex = (game.seasonIndex + 1) % seasons.length;
      logEvent(`🍃 Rozpoczęła się nowa pora roku: ${seasons[game.seasonIndex]}.`);
    }

    if (game.day % 3 === 0) {
      const weather = weatherTypes[random(0, weatherTypes.length - 1)];
      game.weather = weather.name;
      game.temperature = weather.temp;
      logEvent(`${weather.icon} Pogoda się zmieniła: ${weather.name}.`);
    }

    dailyChickenUpdate();
  }

  updateUI();

  if (Date.now() - lastRender > 500) {
    drawWorld();
    lastRender = Date.now();
  }
}

function dailyChickenUpdate() {
  game.chickens.forEach(chicken => {
    chicken.age++;

    chicken.hunger = clamp(chicken.hunger - random(8, 14));
    chicken.thirst = clamp(chicken.thirst - random(10, 16));

    if (chicken.hunger < 25 || chicken.thirst < 25) {
      chicken.happiness = clamp(chicken.happiness - 10);
    } else {
      chicken.happiness = clamp(chicken.happiness + 2);
    }

    if (chicken.hunger < 10 || chicken.thirst < 10) {
      chicken.health = clamp(chicken.health - 8);
    } else if (chicken.hunger > 50 && chicken.thirst > 50) {
      chicken.health = clamp(chicken.health + 2);
    }

    if (
      chicken.sex === "Samica" &&
      chicken.age > 30 &&
      chicken.hunger > 35 &&
      chicken.thirst > 35 &&
      chicken.health > 50
    ) {
      chicken.eggProgress += chicken.happiness > 60 ? 25 : 12;

      if (chicken.eggProgress >= 100) {
        chicken.eggProgress -= 100;
        chicken.eggs++;
        toast(`🥚 ${chicken.name} zniosła jajko!`);
        logEvent(`🥚 ${chicken.name} zniosła jajko.`);
      }
    }

    if (chicken.health <= 0) {
      chicken.health = 1;
      chicken.happiness = 0;
      logEvent(`⚠️ ${chicken.name} wymaga natychmiastowej opieki!`);
    }
  });

  updateUI();
}

function gameLoop() {
  const now = Date.now();

  if (game.speed > 0 && now - lastTick >= 1800) {
    gameTick();
    lastTick = now;
  }

  animationFrame = requestAnimationFrame(gameLoop);
}

/* ---------------------- MAPA IZOMETRYCZNA ---------------------- */

function isoPoint(x, y) {
  const centerX = 500;
  const centerY = 350;

  return {
    x: centerX + (x - 500) * 0.9 - (y - 350) * 0.45,
    y: centerY + (x - 500) * 0.35 + (y - 350) * 0.55
  };
}

function drawDiamond(x, y, width, height, color, stroke = null) {
  ctx.beginPath();
  ctx.moveTo(x, y - height / 2);
  ctx.lineTo(x + width / 2, y);
  ctx.lineTo(x, y + height / 2);
  ctx.lineTo(x - width / 2, y);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();

  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawWorld() {
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(500, 350);
  ctx.scale(game.zoom, game.zoom);
  ctx.translate(-500, -350);

  const sky = ctx.createLinearGradient(0, 0, 0, 700);
  sky.addColorStop(0, "#83b9a1");
  sky.addColorStop(1, "#4c7b53");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1000, 700);

  // Tło i teren.
  drawDiamond(500, 350, 900, 570, "#8cbd72", "#5d945b");

  // Pola trawy.
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 16; col++) {
      const x = 120 + col * 48;
      const y = 110 + row * 42;
      const p = isoPoint(x, y);

      const colors = ["#8dc678", "#84bd6e", "#91c87d", "#7fb86b"];
      drawDiamond(p.x, p.y, 48, 25, colors[(row + col) % colors.length]);
    }
  }

  // Ścieżka.
  ctx.strokeStyle = "#b99b6d";
  ctx.lineWidth = 28;
  ctx.lineCap = "round";
  ctx.beginPath();

  const pathPoints = [
    isoPoint(180, 570),
    isoPoint(320, 500),
    isoPoint(450, 440),
    isoPoint(550, 330),
    isoPoint(730, 250)
  ];

  pathPoints.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });

  ctx.stroke();

  // Staw.
  const pond = isoPoint(770, 480);
  drawDiamond(pond.x, pond.y, 190, 100, "#4c9bb2", "#347d92");

  ctx.globalAlpha = .35;
  drawDiamond(pond.x - 15, pond.y - 8, 90, 38, "#a9e3e5");
  ctx.globalAlpha = 1;

  // Ogród i ozdoby.
  game.decorations.forEach(item => {
    const p = isoPoint(item.x, item.y);
    ctx.font = "30px serif";
    ctx.textAlign = "center";
    ctx.fillText(item.emoji, p.x, p.y);
  });

  // Budynki.
  game.buildings.forEach(building => {
    const p = isoPoint(building.x, building.y);

    ctx.fillStyle = "#00000022";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 16, 48, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    drawDiamond(p.x, p.y + 5, 90, 45, "#9d8a60", "#65563f");

    ctx.font = "47px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(building.emoji, p.x, p.y - 16);

    ctx.font = "bold 11px Nunito";
    ctx.fillStyle = "#243322";
    ctx.fillText(building.name, p.x, p.y + 39);

    if (game.selectedBuilding === building.id) {
      ctx.strokeStyle = "#fff2a1";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 8, 53, 25, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Drzewa.
  const trees = [
    [170, 180], [240, 250], [820, 180], [870, 300],
    [160, 430], [830, 570], [300, 590], [690, 130],
    [920, 420], [100, 300]
  ];

  trees.forEach(([x, y], i) => {
    const p = isoPoint(x, y);

    ctx.fillStyle = "#654c32";
    ctx.fillRect(p.x - 5, p.y - 6, 10, 25);

    ctx.font = `${34 + (i % 3) * 6}px serif`;
    ctx.textAlign = "center";
    ctx.fillText("🌳", p.x, p.y - 8);
  });

  // Kurczaki.
  game.chickens.forEach(chicken => {
    const p = isoPoint(chicken.x, chicken.y);

    ctx.fillStyle = "#00000028";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 13, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (game.selectedChicken === chicken.id) {
      ctx.strokeStyle = "#fff0a0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 1, 25, 23, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = "29px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(chicken.emoji, p.x, p.y);

    if (game.selectedChicken === chicken.id) {
      ctx.font = "bold 11px Nunito";
      ctx.fillStyle = "#203321";
      ctx.fillText(chicken.name, p.x, p.y - 25);
    }
  });

  // Dekoracyjne kwiaty.
  for (let i = 0; i < 24; i++) {
    const x = 150 + (i * 73) % 700;
    const y = 130 + (i * 47) % 450;
    const p = isoPoint(x, y);

    ctx.font = "12px serif";
    ctx.fillText(i % 2 ? "🌼" : "🌸", p.x, p.y);
  }

  ctx.restore();
}

function canvasCoordinates(event) {
  const rect = canvas.getBoundingClientRect();

  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;

  const adjustedX = (x - 500) / game.zoom + 500;
  const adjustedY = (y - 350) / game.zoom + 350;

  return { x: adjustedX, y: adjustedY };
}

function findClickedChicken(x, y) {
  for (const chicken of [...game.chickens].reverse()) {
    const p = isoPoint(chicken.x, chicken.y);
    const distance = Math.hypot(p.x - x, p.y - y);

    if (distance < 35) return chicken;
  }

  return null;
}

function findClickedBuilding(x, y) {
  for (const building of [...game.buildings].reverse()) {
    const p = isoPoint(building.x, building.y);
    const distance = Math.hypot(p.x - x, p.y - y);

    if (distance < 48) return building;
  }

  return null;
}

canvas.addEventListener("click", event => {
  const point = canvasCoordinates(event);

  if (game.tool.startsWith("build:")) {
    const type = game.tool.split(":")[1];
    placeBuilding(type, point.x, point.y);
    return;
  }

  if (game.tool === "move") {
    const chicken = findClickedChicken(point.x, point.y);

    if (chicken) {
      movingChicken = chicken.id;
      toast(`Wybrano ${chicken.name}. Kliknij miejsce docelowe.`);
      return;
    }

    if (movingChicken !== null) {
      const selected = game.chickens.find(c => c.id === movingChicken);

      if (selected) {
        selected.x = point.x;
        selected.y = point.y;
        toast(`${selected.name} zmienił miejsce.`);
      }

      movingChicken = null;
      drawWorld();
      return;
    }
  }

  const chicken = findClickedChicken(point.x, point.y);

  if (chicken) {
    selectChicken(chicken.id);
    return;
  }

  const building = findClickedBuilding(point.x, point.y);

  if (building) {
    game.selectedChicken = null;
    game.selectedBuilding = building.id;
    renderSelected();
    drawWorld();
    $("worldHint").textContent = `${building.emoji} ${building.name}`;
    return;
  }

  game.selectedChicken = null;
  game.selectedBuilding = null;
  renderSelected();
  renderChickenList();
  drawWorld();
});

canvas.addEventListener("mousemove", event => {
  if (game.tool.startsWith("build:")) {
    canvas.style.cursor = "crosshair";
  } else {
    canvas.style.cursor = "pointer";
  }
});

/* ---------------------- ZAPIS I WCZYTYWANIE ---------------------- */

function saveGame() {
  try {
    const data = {
      version: "0.1.0",
      coins: game.coins,
      feed: game.feed,
      water: game.water,
      eggs: game.eggs,
      level: game.level,
      xp: game.xp,
      day: game.day,
      hour: game.hour,
      minute: game.minute,
      seasonIndex: game.seasonIndex,
      weather: game.weather,
      temperature: game.temperature,
      nextChickenId: game.nextChickenId,
      nextBuildingId: game.nextBuildingId,
      chickens: game.chickens,
      buildings: game.buildings,
      decorations: game.decorations
    };

    localStorage.setItem(SAVE_KEY, JSON.stringify(data));

    toast("💾 Gra została zapisana!");
    logEvent("💾 Zapisano postęp gospodarstwa.");
  } catch (error) {
    console.error(error);
    toast("Nie udało się zapisać gry.");
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);

    if (!raw) return false;

    const data = JSON.parse(raw);

    if (!data || !Array.isArray(data.chickens) ||
        !Array.isArray(data.buildings)) {
      return false;
    }

    const numericFields = [
      "coins", "feed", "water", "eggs", "level", "xp",
      "day", "hour", "minute", "seasonIndex",
      "temperature", "nextChickenId", "nextBuildingId"
    ];

    numericFields.forEach(key => {
      if (Number.isFinite(data[key])) {
        game[key] = data[key];
      }
    });

    game.weather = typeof data.weather === "string"
      ? data.weather : "Słonecznie";

    game.chickens = data.chickens;
    game.buildings = data.buildings;
    game.decorations = Array.isArray(data.decorations)
      ? data.decorations : [];

    return true;
  } catch (error) {
    console.error("Błąd odczytu zapisu:", error);
    return false;
  }
}

/* ---------------------- OKNA ---------------------- */

function openModal(title, html) {
  $("modalTitle").textContent = title;
  $("modalContent").innerHTML = html;
  $("modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  $("modalBackdrop").classList.add("hidden");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function openSettings() {
  openModal("⚙️ Ustawienia", `
    <p class="modal-note">Ustawienia gospodarstwa.</p>
    <div class="shop-item">
      <strong>🔊 Dźwięk</strong>
      <p>W tej wersji gra nie odtwarza jeszcze muzyki.</p>
      <button id="toggleSound">${game.sound ? "Wyłącz" : "Włącz"} dźwięk</button>
    </div>
    <div class="shop-item" style="margin-top:10px">
      <strong>💾 Zapis gry</strong>
      <p>Zapis jest przechowywany lokalnie w przeglądarce.</p>
      <button id="settingsSave">Zapisz teraz</button>
    </div>
    <div class="shop-item" style="margin-top:10px">
      <strong>🔄 Nowa gra</strong>
      <p>Rozpoczęcie od początku usunie obecny zapis.</p>
      <button id="resetGame" style="background:#984e45">Rozpocznij od nowa</button>
    </div>
  `);

  $("toggleSound").addEventListener("click", () => {
    game.sound = !game.sound;
    $("soundButton").textContent = game.sound ? "🔊" : "🔇";
    $("toggleSound").textContent = game.sound ? "Wyłącz dźwięk" : "Włącz dźwięk";
  });

  $("settingsSave").addEventListener("click", saveGame);

  $("resetGame").addEventListener("click", () => {
    if (!confirm("Czy na pewno rozpocząć nową grę? Obecny zapis zostanie usunięty.")) {
      return;
    }

    localStorage.removeItem(SAVE_KEY);
    location.reload();
  });
}

/* ---------------------- OBSŁUGA PRZYCISKÓW ---------------------- */

$("feedAllButton").addEventListener("click", feedAll);
$("waterAllButton").addEventListener("click", waterAll);
$("collectButton").addEventListener("click", collectEggs);
$("addChickenButton").addEventListener("click", addChicken);
$("buildButton").addEventListener("click", openBuildMenu);
$("shopButton").addEventListener("click", openShop);
$("marketButton").addEventListener("click", openMarket);
$("saveButton").addEventListener("click", saveGame);
$("settingsButton").addEventListener("click", openSettings);
$("closeModal").addEventListener("click", closeModal);

$("soundButton").addEventListener("click", () => {
  game.sound = !game.sound;
  $("soundButton").textContent = game.sound ? "🔊" : "🔇";
  toast(game.sound ? "Dźwięk włączony." : "Dźwięk wyłączony.");
});

$("modalBackdrop").addEventListener("click", event => {
  if (event.target === $("modalBackdrop")) {
    closeModal();
  }
});

document.querySelectorAll("[data-speed]").forEach(button => {
  button.addEventListener("click", () => {
    game.speed = Number(button.dataset.speed);

    document.querySelectorAll("[data-speed]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    toast(game.speed === 0 ? "⏸ Gra zatrzymana." : `▶ Tempo gry: ${game.speed}×`);
  });
});

document.querySelectorAll("[data-tool]").forEach(button => {
  button.addEventListener("click", () => {
    game.tool = button.dataset.tool;

    document.querySelectorAll("[data-tool]").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("worldHint").textContent =
      game.tool === "move"
        ? "🧭 Wybierz kurczaka, a następnie miejsce docelowe."
        : "👆 Kliknij kurczaka, aby zobaczyć jego potrzeby.";

    drawWorld();
  });
});

$("zoomIn").addEventListener("click", () => {
  game.zoom = Math.min(1.5, game.zoom + 0.1);
  $("zoomValue").textContent = `${Math.round(game.zoom * 100)}%`;
  drawWorld();
});

$("zoomOut").addEventListener("click", () => {
  game.zoom = Math.max(0.7, game.zoom - 0.1);
  $("zoomValue").textContent = `${Math.round(game.zoom * 100)}%`;
  drawWorld();
});

/* ---------------------- START GRY ---------------------- */

function initializeGame() {
  const loaded = loadGame();

  if (loaded) {
    toast("💾 Wczytano poprzedni zapis.");
    logEvent("💾 Wczytano poprzedni stan gospodarstwa.");
  } else {
    logEvent("🌱 Rozpoczęto nową przygodę na farmie.");
  }

  updateUI();
  drawWorld();

  setInterval(() => {
    if (game.speed > 0) {
      saveGame();
    }
  }, 60000);

  gameLoop();
}

initializeGame();

window.addEventListener("beforeunload", () => {
  try {
    const data = {
      version: "0.1.0",
      coins: game.coins,
      feed: game.feed,
      water: game.water,
      eggs: game.eggs,
      level: game.level,
      xp: game.xp,
      day: game.day,
      hour: game.hour,
      minute: game.minute,
      seasonIndex: game.seasonIndex,
      weather: game.weather,
      temperature: game.temperature,
      nextChickenId: game.nextChickenId,
      nextBuildingId: game.nextBuildingId,
      chickens: game.chickens,
      buildings: game.buildings,
      decorations: game.decorations
    };

    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Nie udało się zapisać postępu:", error);
  }
});
