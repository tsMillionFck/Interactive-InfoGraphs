// DOM Elements
const slider = document.getElementById("time-slider");
const debrisField = document.getElementById("debris-field");
const yearDisplay = document.getElementById("year-display");
// const countDisplay = document.getElementById("count-display"); // Removed as now shown in chart tooltip/legend implicitly or we can keep it if needed, but the design removed it.
const eventDisplay = document.getElementById("event-display");
const descDisplay = document.getElementById("desc-display");

// Chart.js Setup
// Chart Globals
const ctx = document.getElementById("debrisChart").getContext("2d");
let myChart = null;
let currentChartType = "line";
let currentIndex = 0;
const chartButtons = document.querySelectorAll(".btn-chart");

// Data Prep
const labels = timelineData.map((d) => d.year);
const debrisCounts = timelineData.map((d) => d.debrisCount);
const satelliteCounts = timelineData.map((d) => d.activeSatellites);

// Chart Configuration Generators
function getChartConfig(type, index) {
  // Common Options
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: "#94a3b8", font: { family: "Inter", size: 10 } },
      },
      tooltip: {
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        titleColor: "#f8fafc",
        bodyColor: "#cbd5e1",
        borderColor: "#334155",
        borderWidth: 1,
      },
    },
  };

  if (type === "line" || type === "bar") {
    return {
      type: type,
      data: {
        labels: labels,
        datasets: [
          {
            label: "Debris Objects",
            data: debrisCounts,
            backgroundColor:
              type === "line" ? "rgba(239, 68, 68, 0.2)" : "#ef4444",
            borderColor: "#ef4444",
            borderWidth: 2,
            tension: 0.4,
            pointBackgroundColor: "#ef4444",
            pointRadius: (ctx) => (ctx.dataIndex === index ? 6 : 3),
            pointHoverRadius: 8,
            // Bar specific
            barPercentage: 0.6,
            categoryPercentage: 0.8,
          },
          {
            label: "Active Satellites",
            data: satelliteCounts,
            backgroundColor:
              type === "line" ? "rgba(59, 130, 246, 0.2)" : "#3b82f6",
            borderColor: "#3b82f6",
            borderWidth: 2,
            tension: 0.4,
            pointBackgroundColor: "#3b82f6",
            pointRadius: (ctx) => (ctx.dataIndex === index ? 6 : 3),
            pointHoverRadius: 8,
          },
        ],
      },
      options: {
        ...commonOptions,
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: "#334155" },
            ticks: { color: "#64748b" },
          },
          x: {
            grid: { color: "transparent" },
            ticks: { color: "#64748b" },
          },
        },
        interaction: {
          mode: "index",
          intersect: false,
        },
      },
      plugins: [],
    };
  } else if (type === "pie") {
    // Pie Chart shows CURRENT YEAR Snapshot
    const currentData = timelineData[index];
    return {
      type: "doughnut", // Doughnut looks more "HUD" like
      data: {
        labels: ["Debris", "Satellites"],
        datasets: [
          {
            data: [currentData.debrisCount, currentData.activeSatellites],
            backgroundColor: ["#ef4444", "#3b82f6"],
            borderColor: "#1e293b", // Matches card bg or dark
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        ...commonOptions,
        cutout: "60%",
        plugins: {
          ...commonOptions.plugins,
          title: {
            display: true,
            text: `Year: ${currentData.year}`,
            color: "#94a3b8",
          },
        },
      },
    };
  }
}

function initChart() {
  if (myChart) myChart.destroy();
  const config = getChartConfig(currentChartType, currentIndex);
  myChart = new Chart(ctx, config);
}

// Button Listeners
const chartHint = document.getElementById("chart-hint");

function updateChartHint(type) {
  if (type === "line" || type === "bar") {
    chartHint.innerText = "Drag the slider to highlight specific years.";
  } else if (type === "pie") {
    chartHint.innerText =
      "Drag the slider to see how the debris ratio changes.";
  }
}

chartButtons.forEach((btn) => {
  btn.addEventListener("click", (e) => {
    // UI Toggle
    chartButtons.forEach((b) => b.classList.remove("active"));
    e.target.classList.add("active");

    // Logic
    currentChartType = e.target.getAttribute("data-type");
    initChart();
    updateChartHint(currentChartType);
  });
});

// Initialize
initChart();
updateChartHint(currentChartType);
updateSystem(0);

// Listener
slider.addEventListener("input", (e) => {
  currentIndex = parseInt(e.target.value);
  updateSystem(currentIndex);
});

function updateSystem(index) {
  currentIndex = index; // Sync
  const data = timelineData[index];

  // 1. Update Text
  yearDisplay.innerText = data.year;
  eventDisplay.innerText = data.event;
  descDisplay.innerText = data.description;

  // 2. Render Debris
  const dotsToRender = Math.floor(data.debrisCount / 50);
  renderDebris(dotsToRender);

  // 3. Update Chart
  if (currentChartType === "pie") {
    // Update Data directly for animation
    myChart.data.datasets[0].data = [data.debrisCount, data.activeSatellites];
    myChart.options.plugins.title.text = `Year: ${data.year}`;
    myChart.update();
  } else {
    // For Line/Bar, we just need to re-render to trigger the pointRadius scriptable option
    // or update the color array.

    // Manual Highlight for Bar Chart Colors if needed, but pointRadius handles Line/Bar logic mostly.
    // Let's ensure update happens.
    const colorsRed = new Array(timelineData.length).fill(
      currentChartType === "bar" ? "#ef4444" : "rgba(239, 68, 68, 0.2)"
    );
    const colorsBlue = new Array(timelineData.length).fill(
      currentChartType === "bar" ? "#3b82f6" : "rgba(59, 130, 246, 0.2)"
    );

    if (currentChartType === "bar") {
      // Highlight active bar with slightly different opacity or border?
      // Let's just keep it simple for now as requested.
    }

    myChart.update();
  }
}

/* Find the renderDebris function and REPLACE the loop logic with this: */

function renderDebris(count) {
  debrisField.innerHTML = "";

  for (let i = 0; i < count; i++) {
    const dot = document.createElement("div");
    dot.classList.add("debris-dot");

    // PHYSICS UPDATE:
    // Earth Radius is now 60px.
    // We start orbits at 70px minimum so they float above surface.
    // Max distance increased to fill the 600px container (Radius 300px).
    const distance = 70 + Math.random() * 210;

    const speed = 10 + Math.random() * 30;

    dot.style.setProperty("--orbit-radius", `${distance}px`);
    dot.style.animationDuration = `${speed}s`;
    dot.style.animationDelay = `-${Math.random() * 20}s`;

    // SIZE UPDATE:
    if (distance < 110) {
      // Close orbit (Crowded/Danger) -> BIGGER
      dot.style.backgroundColor = "#dc2626";
      dot.style.width = "6px"; /* Was 3px */
      dot.style.height = "6px";
    } else {
      // Far orbit (Satellites) -> BIGGER
      dot.style.backgroundColor = "#2563eb";
      dot.style.width = "4px"; /* Was 2px */
      dot.style.height = "4px";
    }

    debrisField.appendChild(dot);
  }
}
