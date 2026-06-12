const currencySymbols = {
  USD: "$",
  NOK: "kr",
  EUR: "€",
  JPY: "¥",
};

const form = document.querySelector("#converter-form");
const amountInput = document.querySelector("#amount");
const fromCurrency = document.querySelector("#from-currency");
const toCurrency = document.querySelector("#to-currency");
const currencySymbol = document.querySelector("#currency-symbol");
const resultBox = document.querySelector("#result");
const resultText = document.querySelector("#result-text");
const lastUpdatedText = document.querySelector("#last-updated");
const convertButton = form.querySelector('button[type="submit"]');
const quickButtons = document.querySelectorAll(".quick-button-list button");

function formatAmount(amount, currency) {
  // Intl.NumberFormat adds thousands separators and avoids long decimals.
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: currency === "JPY" ? 0 : 2,
  }).format(amount);
}

function showResult(message, isError = false) {
  resultBox.classList.toggle("error", isError);
  resultText.textContent = message;
}

function updateSelectedCurrencies() {
  currencySymbol.textContent = currencySymbols[fromCurrency.value];

  // Highlight a quick button when it matches the dropdown selections.
  quickButtons.forEach(function (button) {
    const isSelected =
      button.dataset.from === fromCurrency.value &&
      button.dataset.to === toCurrency.value;

    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", isSelected);
  });
}

async function showConversion() {
  const amount = Number(amountInput.value);
  const from = fromCurrency.value;
  const to = toCurrency.value;

  if (!Number.isFinite(amount) || amount <= 0) {
    showResult("Please enter an amount greater than zero.", true);
    return;
  }

  // No API request is needed when both currencies are the same.
  if (from === to) {
    showResult(
      `${formatAmount(amount, from)} ${from} ≈ ` +
        `${formatAmount(amount, to)} ${to}`,
    );
    return;
  }

  showResult("Fetching the latest exchange rate...");
  convertButton.disabled = true;
  convertButton.textContent = "Converting...";

  try {
    // Frankfurter does not need an API key. The selected currencies become
    // part of the URL, for example: /v2/rate/USD/NOK
    const apiUrl = `https://api.frankfurter.dev/v2/rate/${from}/${to}`;
    const response = await fetch(apiUrl);

    if (!response.ok) {
      throw new Error("The exchange-rate request was not successful.");
    }

    const data = await response.json();

    if (!Number.isFinite(data.rate)) {
      throw new Error("The API response did not include a valid rate.");
    }

    // The API rate is the value of one "from" currency in the "to" currency.
    const convertedAmount = amount * data.rate;

    // Build a readable sentence and place it in the result area.
    showResult(
      `${formatAmount(amount, from)} ${from} ≈ ` +
        `${formatAmount(convertedAmount, to)} ${to}`,
    );
    lastUpdatedText.textContent = `Last updated: ${data.date} · Frankfurter`;
  } catch (error) {
    console.error(error);
    showResult(
      "Sorry, the exchange rate could not be loaded. Please try again.",
      true,
    );
  } finally {
    convertButton.disabled = false;
    convertButton.textContent = "Convert currency";
  }
}

// Submitting the form happens when the button is clicked or Enter is pressed.
form.addEventListener("submit", async function (event) {
  event.preventDefault();
  await showConversion();
});

fromCurrency.addEventListener("change", function () {
  updateSelectedCurrencies();
});

toCurrency.addEventListener("change", function () {
  updateSelectedCurrencies();
});

// A quick button copies its currency pair into the two dropdowns.
quickButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    fromCurrency.value = button.dataset.from;
    toCurrency.value = button.dataset.to;
    updateSelectedCurrencies();
    showResult("Currencies selected. Choose Convert to see the latest rate.");
  });
});

updateSelectedCurrencies();

// Run the default NOK to USD conversion as soon as the page is ready.
showConversion();
