// --- Dados Mockup (Simulação) ---
const MOCK_ROUTES = [
  {
    id: "route1",
    name: "Rota Expressa Centro",
    price: "R$ 15,00",
    arrival: "9:35 AM",
    van: "Alpha",
    capacity: "18/20",
  },
  {
    id: "route2",
    name: "Rota Econômica Bairro Sul",
    price: "R$ 10,00",
    arrival: "9:45 AM",
    van: "Beta",
    capacity: "15/20",
  },
  {
    id: "route3",
    name: "Rota Noturna",
    price: "R$ 20,00",
    arrival: "10:00 AM",
    van: "Gama",
    capacity: "10/20",
  },
];

let vanData = {
  id: "",
  name: "",
  arrivalTime: "",
  origin: "",
  destination: "",
  frequency: "unico",
  days: ["data_unica"],
  passengers: [
    { name: "Maria Silva", status: "A BORDO", id: "maria_s" },
    { name: "João Oliveira", status: "RESERVADO", id: "joao_o" },
    { name: "Ana Souza", status: "RESERVADO", id: "ana_s" },
  ],
};

let userIsDriver = false;
let isReserved = false;
let selectedDays = ["data_unica"];
let selectedRouteId = null;
let selectedFrequency = "unico";

// ---------------------------
// WHITELIST: Passageiros (Telefone - Apenas dígitos!)
const ALLOWED_PHONES = [
  "11941713707", // Adicione os demais telefones de passageiros aqui
];
// ---------------------------
// WHITELIST: Motoristas (Código de Identificação - String/Texto!)
const ALLOWED_DRIVERS = [
  "NilsonVolpato134",
  "VANALPHA101", // Adicione os códigos de motoristas aqui
];
// ---------------------------

// --- Temas ---
function setTheme(isDark) {
  const body = document.body;
  const toggleBtn = document.getElementById("theme-toggle-btn");
  if (!toggleBtn) return;
  if (isDark) {
    body.classList.add("dark-mode");
    toggleBtn.innerHTML = "&#9790;";
    toggleBtn.title = "Alternar para Tema Claro";
    localStorage.setItem("theme", "dark");
  } else {
    body.classList.remove("dark-mode");
    toggleBtn.innerHTML = "&#9788;";
    toggleBtn.title = "Alternar para Tema Escuro";
    localStorage.setItem("theme", "light");
  }
}
function toggleTheme() {
  const isCurrentlyDark = document.body.classList.contains("dark-mode");
  setTheme(!isCurrentlyDark);
}

// --- Helper: normaliza telefone para somente dígitos ---
function normalizePhone(phone) {
  if (!phone) return "";
  return phone.replace(/\D/g, "");
}

// --- Navegação entre telas com efeito fade ---
const FADE_MS = 200; // DEVE CASAR COM --fade-duration NO CSS (200ms)
function showScreen(screenId) {
  const screens = document.querySelectorAll(".screen");
  const target = document.getElementById(screenId);
  if (!target) return;

  screens.forEach((s) => {
    if (s.classList.contains("visible")) {
      s.classList.remove("visible");
      setTimeout(() => {
        if (!s.classList.contains("visible")) s.classList.add("hidden");
      }, FADE_MS);
    }
  });

  target.classList.remove("hidden");
  void target.offsetWidth;
  setTimeout(() => {
    target.classList.add("visible");
  }, 20);
}

// --- Reset estado tela principal ---
function resetMainScreenState() {
  selectedDays = ["data_unica"];
  selectedRouteId = null;
  selectedFrequency = "unico";
  const originInput = document.getElementById("origin-input");
  const destInput = document.getElementById("dest-input");
  if (originInput) originInput.value = "";
  if (destInput) destInput.value = "";
  setupFrequencySelection();
  setupDaySelection();
  renderRouteOptions();
  checkReservationConditions();
}

// --- Funções de Navegação para o Usuário e Logout ---
function voltarParaUserMain(isLogout = false) {
  userIsDriver = false;
  isReserved = false;

  // Se for logout, reseta o estado e volta para a tela de login principal
  if (isLogout) {
    alert("Sessão encerrada com sucesso. Faça login novamente para continuar.");
    resetMainScreenState(); // Reseta estados globais
    showScreen("login-screen");
    return;
  }

  // Se não é logout (e.g., vindo da tela de detalhes), volta para a tela principal
  resetMainScreenState(); // Reseta campos da tela principal
  showScreen("main-user-screen");
}

/**
 * Encerra a sessão do motorista, voltando para a tela de login de motorista.
 */
function fazerDriverPanelLogout() {
  userIsDriver = false;
  alert("Sessão do motorista encerrada com sucesso.");
  showScreen("driver-login"); // Volta para a tela de login do motorista.
}

// --- Frequency / Day selection ---
function setupFrequencySelection() {
  const freqTabs = document.querySelectorAll(".frequency-tab");
  const dayContainer = document.getElementById("day-selection-container");
  if (!freqTabs.length || !dayContainer) return;

  freqTabs.forEach((tab) => {
    tab.onclick = null;
    const freqType = tab.getAttribute("data-frequency");
    if (freqType === selectedFrequency) tab.classList.add("active");
    else tab.classList.remove("active");

    tab.onclick = () => {
      selectedFrequency = freqType;
      freqTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      if (selectedFrequency === "semanal") {
        dayContainer.classList.remove("hidden");
        if (selectedDays.includes("data_unica")) selectedDays = [];
      } else {
        dayContainer.classList.add("hidden");
        selectedDays = ["data_unica"];
      }
      setupDaySelection();
      checkReservationConditions();
    };
  });
  if (selectedFrequency === "semanal") dayContainer.classList.remove("hidden");
  else dayContainer.classList.add("hidden");
}

function setupDaySelection() {
  const dayTabs = document.querySelectorAll(".day-tab");
  if (!dayTabs.length) return;
  dayTabs.forEach((tab) => {
    tab.onclick = null;
    const day = tab.getAttribute("data-day");
    if (selectedDays.includes(day)) tab.classList.add("active");
    else tab.classList.remove("active");

    tab.onclick = () => {
      tab.classList.toggle("active");
      const idx = selectedDays.indexOf(day);
      if (tab.classList.contains("active")) {
        if (idx === -1) selectedDays.push(day);
      } else {
        if (idx > -1) selectedDays.splice(idx, 1);
      }
      checkReservationConditions();
    };
  });
}

// --- Renders rotas com destaque ---
function renderRouteOptions() {
  const routeOptionsContainer = document.getElementById("route-options");
  const routeMessage = document.getElementById("route-message");
  const originInput = document.getElementById("origin-input");
  const destinationInput = document.getElementById("dest-input");
  if (!originInput || !destinationInput) return;

  const origin = originInput.value.trim();
  const destination = destinationInput.value.trim();

  if (origin.length > 5 && destination.length > 5) {
    routeMessage.style.display = "none";
    routeOptionsContainer.innerHTML = MOCK_ROUTES.map((route) => {
      const isSelected = selectedRouteId === route.id ? "selected" : "";
      return `
<div class="route-card ${isSelected}" data-route-id="${route.id}" onclick="selectRoute('${route.id}')">
 <div class="route-info">
 <span class="route-name">${route.name}</span>
 <span>Previsão: ${route.arrival}</span>
 <span style="font-size:0.9em; color: var(--primary-color);">${route.van} - Assentos: ${route.capacity}</span>
 </div>
 <span class="route-price">${route.price}</span>
 </div>`;
    }).join("");
  } else {
    routeMessage.style.display = "block";
    routeOptionsContainer.innerHTML = "";
    routeMessage.textContent =
      "Preencha Origem e Destino para buscar rotas disponíveis.";
  }
}

function selectRoute(routeId) {
  document
    .querySelectorAll(".route-card")
    .forEach((card) => card.classList.remove("selected"));
  const selectedCard = document.querySelector(
    `.route-card[data-route-id="${routeId}"]`
  );
  if (selectedCard) {
    selectedCard.classList.add("selected");
    selectedRouteId = routeId;
  }
  checkReservationConditions();
}

function checkReservationConditions() {
  const reserveBtn = document.getElementById("reserve-btn");
  const reservationMessage = document.getElementById("reservation-message");
  const originInput = document.getElementById("origin-input");
  const destinationInput = document.getElementById("dest-input");
  if (!originInput || !destinationInput || !reserveBtn || !reservationMessage)
    return;

  const origin = originInput.value.trim();
  const destination = destinationInput.value.trim();
  const hasRouteData = origin.length > 5 && destination.length > 5;
  const hasRouteSelected = selectedRouteId !== null;
  const isWeeklyAndNoDays =
    selectedFrequency === "semanal" && selectedDays.length === 0;

  if (hasRouteData) renderRouteOptions();

  const isReadyToReserve =
    hasRouteData && hasRouteSelected && !isWeeklyAndNoDays;
  reserveBtn.disabled = !isReadyToReserve;

  if (isReadyToReserve) {
    const route = MOCK_ROUTES.find((r) => r.id === selectedRouteId);
    reservationMessage.innerHTML = `✅ Confirmação: <strong>${route.name}</strong> selecionada.`;
  } else if (isWeeklyAndNoDays) {
    reservationMessage.textContent =
      "No modo Semanal, selecione pelo menos um dia de uso.";
  } else if (!hasRouteData) {
    reservationMessage.textContent = "Preencha os campos Origem e Destino.";
    selectedRouteId = null;
  } else if (hasRouteData && !hasRouteSelected) {
    reservationMessage.textContent =
      "Selecione uma das Rotas/Vans disponíveis.";
  } else reservationMessage.textContent = "";
}

// --- Login de Passageiro (com normalização de Telefone) ---
function simularLogin() {
  const phoneInput = document.getElementById("phone");
  if (!phoneInput) return;
  const raw = phoneInput.value || "";
  const normalized = normalizePhone(raw);

  if (normalized.length < 10) {
    alert("Por favor, informe seu número de telefone completo.");
    return;
  }

  const allowed = ALLOWED_PHONES.includes(normalized);
  if (!allowed) {
    alert("Acesso negado: número não autorizado para este ambiente.");
    return;
  }

  resetMainScreenState();
  showScreen("main-user-screen");
}

// --- FUNÇÕES DE CONTROLE DO POP-UP ---
/**
 * CORREÇÃO DE FLUXO: Garantindo que o Pop-up seja exibido de forma consistente.
 */
function showConfirmationPopup(vanDetails) {
  const popup = document.getElementById("reservation-popup");
  if (!popup) {
    console.error("Elemento reservation-popup não encontrado.");
    return;
  }

  document.getElementById("van-model-popup").textContent =
    vanDetails.marcaModelo;
  document.getElementById("van-plate-popup").textContent = vanDetails.placa;
  document.getElementById("van-origin-popup").textContent =
    vanDetails.pontoEspera;
  document.getElementById("van-arrival-popup").textContent =
    vanDetails.horarioPrevisto;

  // Garante que o pop-up esteja acima e visível
  popup.classList.remove("hidden");
  void popup.offsetWidth;
  popup.classList.add("visible");
}

/**
 * CORREÇÃO DE FLUXO E TEMPORIZAÇÃO: Controla a exibição do pop-up e a transição de tela.
 */
function fazerReserva() {
  if (selectedRouteId === null) {
    alert("Selecione uma rota antes de confirmar.");
    return;
  }

  const route = MOCK_ROUTES.find((r) => r.id === selectedRouteId);
  const origin = document.getElementById("origin-input").value.trim();
  const destinationInput = document.getElementById("dest-input");
  const destination = destinationInput.value.trim();

  const vanDetails = {
    placa: "ABC-1234",
    marcaModelo: "Mercedes Sprinter",
    pontoEspera: origin || "Endereço não definido",
    horarioPrevisto: route ? route.arrival : "Indefinido",
    rotaNome: route ? route.name : "Indefinida",
  };

  // 1. Exibe o pop-up
  showConfirmationPopup(vanDetails);

  // 2. Adiciona o usuário simulado à lista de passageiros
  if (!isReserved) {
    vanData.passengers.push({
      name: "Usuário (Simulado)",
      status: "RESERVADO",
      id: "cliente_sim",
    });
    isReserved = true;
  }

  // 3. Gerencia o desaparecimento do pop-up e a transição de tela APÓS A EXIBIÇÃO.
  // 3000ms (3 segundos) é o tempo que o usuário verá o pop-up.
  setTimeout(() => {
    const popup = document.getElementById("reservation-popup");

    // Faz o pop-up desaparecer (inicia o fade-out)
    if (popup) popup.classList.remove("visible");

    // Espera o fade-out do pop-up terminar (300ms, baseado no CSS transition)
    setTimeout(() => {
      if (popup) popup.classList.add("hidden");

      // Transição para a tela de detalhes da reserva

      // Atualiza os detalhes da tela de reserva
      document.getElementById("reserved-origin").textContent = origin;
      document.getElementById("reserved-destination").textContent = destination;
      document.getElementById("reserved-van-name").textContent =
        vanDetails.rotaNome;
      document.getElementById("reserved-days-list").textContent =
        selectedFrequency === "unico"
          ? "Hoje (Viagem Única)"
          : selectedDays
              .map((d) => d.charAt(0).toUpperCase() + d.slice(1))
              .join(", ");

      updatePassengerLists();
      showScreen("reservation-details");

      // Reseta o estado de seleção da rota (para próxima reserva)
      selectedRouteId = null;
      resetMainScreenState();
    }, 300);
  }, 3000);
}

// --- Login de Motorista (por Código de Texto/ID) ---
function mostrarDriverLogin() {
  showScreen("driver-login");
}

function simularDriverLogin() {
  const driverInput = document.getElementById("driver-phone");
  if (!driverInput) return;

  const driverId = driverInput.value.trim();

  if (!driverId) {
    alert("Por favor, informe o Código de Identificação.");
    return;
  }

  const allowed = ALLOWED_DRIVERS.includes(driverId);

  if (!allowed) {
    alert("Acesso negado: Este código não está cadastrado como motorista.");
    return;
  }

  userIsDriver = true;
  updatePassengerLists();
  showScreen("driver-panel");
}

function simularProximaParada() {
  alert("Próxima Parada Confirmada!");
}

function simularEncerramentoRota() {
  alert("Rota encerrada. Você será redirecionado para o login de motorista.");
  mostrarDriverLogin();
}

function cancelarReserva() {
  vanData.passengers = vanData.passengers.filter((p) => p.id !== "cliente_sim");
  isReserved = false;
  alert("Sua reserva foi cancelada com êxito.");
  voltarParaUserMain();
}

// --- Passengers rendering ---
function updatePassengerLists() {
  const passengerListClient = document.getElementById("passenger-list-view");
  const passengerListDriver = document.getElementById("driver-passenger-list");
  if (passengerListClient) {
    passengerListClient.innerHTML = vanData.passengers
      .map((p) => {
        const statusClass =
          p.status === "A BORDO" ? "status-aboard" : "status-reserved";
        return `<li class="passenger-item"><span class="passenger-name">${p.name}</span><span class="status-badge ${statusClass}">${p.status}</span></li>`;
      })
      .join("");
  }

  if (passengerListDriver) {
    passengerListDriver.innerHTML = vanData.passengers
      .map((p) => {
        let actionsHTML = "";
        if (p.status === "RESERVADO") {
          actionsHTML = `
            <div class="driver-actions">
              <button class="btn btn-accent" onclick="validarEmbarque('${p.id}')">Confirmar Embarque</button>
              <button class="btn btn-danger" onclick="removerPassageiro('${p.id}')">Ausente</button>
            </div>`;
        } else if (p.status === "A BORDO") {
          actionsHTML = `<div class="driver-actions"><span class="status-badge status-aboard">A BORDO</span></div>`;
        }
        return `
        <li class="passenger-item">
          <span class="passenger-name">${p.name}</span>
          ${actionsHTML}
        </li>`;
      })
      .join("");
  }
}

function validarEmbarque(passengerId) {
  const passenger = vanData.passengers.find((p) => p.id === passengerId);
  if (passenger) {
    passenger.status = "A BORDO";
    if (passenger.id === "cliente_sim")
      alert(`Embarque confirmado para o Usuário Simulado.`);
    updatePassengerLists();
  }
}

function removerPassageiro(passengerId) {
  vanData.passengers = vanData.passengers.filter((p) => p.id !== passengerId);
  if (passengerId === "cliente_sim") {
    isReserved = false;
    alert("Sua reserva foi removida pelo motorista por ausência.");
    voltarParaUserMain();
  } else {
    alert("Passageiro removido.");
    updatePassengerLists();
  }
}

// --- Inicialização ---
document.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("theme");
  setTheme(savedTheme === "dark");

  setupFrequencySelection();
  setupDaySelection();

  const login = document.getElementById("login-screen");
  if (login) {
    login.classList.remove("hidden");
    setTimeout(() => {
      login.classList.add("visible");
    }, 20);
  }
});
