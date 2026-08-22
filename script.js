
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const qs = (s) => document.querySelector(s);

  const tools = [
    ["GPA Calculator","🎓","Students","Calculate a weighted GPA.",gpa],
    ["Grade Needed","📝","Students","Find the score needed on a final.",gradeNeeded],
    ["Assignment Planner","📋","Students","Turn assignments into a clear list.",assignmentPlanner],
    ["Flashcards","🧠","Students","Make simple study flashcards.",flashcards],
    ["Study Break Planner","☕","Students","Plan focus and break periods.",studyBreak],
    ["Read Aloud","🔊","Easy Life","Have text read aloud by your browser.",readAloud],
    ["Voice Notes","🎙️","Easy Life","Speak a note using browser speech recognition.",voiceNotes],
    ["Big Calculator","➕","Easy Life","Large, easy-to-use calculator.",bigCalculator],
    ["Large Text Reader","🔎","Easy Life","Read text in a much larger size.",largeReader],
    ["Daily Planner","🗓️","Easy Life","Make a simple daily checklist.",dailyPlanner],
    ["Calculator","🔢","Money & Math","Basic arithmetic.",calculator],
    ["Percentage Calculator","%","Money & Math","Find a percentage of a number.",percentage],
    ["Tip & Split Bill","💵","Money & Math","Calculate tip and split a bill.",tipSplit],
    ["Discount Calculator","🏷️","Money & Math","Find sale price and savings.",discount],
    ["Loan Payment","🏦","Money & Math","Estimate monthly loan payment.",loan],
    ["Savings Goal","🎯","Money & Math","Find a monthly saving amount.",savingsTool],
    ["Profit Margin","📈","Money & Math","Calculate profit and margin.",profit],
    ["Unit Converter","📏","Conversions","Convert common measurements.",units],
    ["Temperature Converter","🌡️","Conversions","Convert Celsius, Fahrenheit and Kelvin.",temperature],
    ["Time Converter","⏰","Conversions","Convert seconds, minutes and hours.",timeConverter],
    ["Date Difference","📅","Dates & Time","Count days between dates.",dateDifference],
    ["Add Days to Date","➕","Dates & Time","Find a date in the future or past.",addDays],
    ["Age Calculator","🎂","Dates & Time","Calculate age from a birth date.",ageCalculator],
    ["Countdown Timer","⏱️","Dates & Time","Run a simple countdown.",countdown],
    ["Stopwatch","⏲️","Dates & Time","Time an activity.",stopwatch],
    ["Work Hours Calculator","🧑‍💻","Work & Study","Calculate hours after breaks.",workHours],
    ["Hourly Pay Calculator","💼","Work & Study","Estimate pay from hours and rate.",hourlyPay],
    ["Pomodoro Timer","🍅","Work & Study","Focus for a set study/work period.",pomodoro],
    ["Study Session Planner","📚","Work & Study","Split study time into sessions.",studyPlan],
    ["Word Counter","🔤","Writing","Count words, characters and sentences.",wordCounter],
    ["Case Converter","Aa","Writing","Convert text case.",caseConverter],
    ["Text Cleaner","🧹","Writing","Remove extra spaces and blank lines.",textCleaner],
    ["Readability Helper","📖","Writing","Estimate reading complexity.",readability],
    ["JSON Formatter","{}","Digital","Format and validate JSON.",jsonFormatter],
    ["URL Encoder","🔗","Digital","Encode text for a URL.",urlEncoder],
    ["Base64 Encoder","🔣","Digital","Encode text as Base64.",base64Encoder],
    ["Password Generator","🔐","Digital","Generate a random password locally.",passwordGenerator],
    ["QR Code","▦","Digital","Create a QR code from text or a link.",qrCode],
    ["Grocery List","🛒","Planning","Save a grocery list locally.",groceryList],
    ["Task Checklist","☑️","Planning","Turn lines into a checklist.",taskChecklist],
    ["Notes","📝","Planning","Save a quick note locally.",notes],
    ["Decision List","📋","Planning","Randomly choose one option.",decisionList],
    ["Color Picker","🎨","Design","Pick and copy a HEX color.",colorPicker],
    ["Gradient Generator","🌈","Design","Create a CSS gradient.",gradientGenerator],
    ["Fuel Cost Calculator","⛽","Transport","Estimate fuel cost.",fuelCost],
    ["Electricity Cost Calculator","⚡","Home","Estimate monthly electricity cost.",electricityCost]
  ];

  const categories = ["All", ...new Set(tools.map(t => t[2]))];
  let active = "All";
  let favorites = loadJSON("saimFavs", []);
  let countdownId = null;
  let countdownSeconds = 300;
  let stopwatchId = null;
  let stopwatchStart = 0;
  let stopwatchElapsed = 0;
  let recognition = null;
  let speechBuffer = "";
  let speechListening = false;

  const grid = $("grid");
  const favGrid = $("favGrid");
  const modal = $("modal");
  const modalBody = $("modalBody");

  function loadJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
    catch { return fallback; }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
    }[c]));
  }

  function input(id, label, type="number", placeholder="") {
    return `<label>${label}<input id="${id}" type="${type}" placeholder="${placeholder}" inputmode="${type==="number"?"decimal":"text"}"></label>`;
  }

  function output(text="Your result will appear here.") {
    return `<div class="result" id="result">${escapeHTML(text)}</div>`;
  }

  function value(id) {
    return $(id)?.value ?? "";
  }

  function num(id) {
    const n = Number(value(id));
    return Number.isFinite(n) ? n : NaN;
  }

  function showResult(text) {
    const result = $("result");
    if (result) result.textContent = String(text);
    toast("Done");
  }

  function openTool(tool) {
    modalBody.innerHTML =
      `<label style="color:var(--cyan);font-size:10px;letter-spacing:.2em;font-weight:900">${escapeHTML(tool[2])}</label>
       <h2>${escapeHTML(tool[0])}</h2>
       <div class="form">${tool[4]()}</div>`;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    setTimeout(() => modalBody.querySelector("input,textarea,select,button")?.focus(), 50);
  }

  function closeTool() {
    stopRecognition();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    modal.classList.remove("open");
    document.body.style.overflow = "";
  }

  function render() {
    const query = value("search").trim().toLowerCase();
    grid.innerHTML = "";
    const list = tools.filter(t =>
      (active === "All" || t[2] === active) &&
      t[0].toLowerCase().includes(query)
    );
    list.forEach(t => makeCard(t, grid));
    $("empty").hidden = list.length > 0;

    favGrid.innerHTML = "";
    if (!favorites.length) {
      favGrid.innerHTML = '<div class="empty">Star tools above and they will appear here.</div>';
    } else {
      favorites.map(i => tools[i]).filter(Boolean).forEach(t => makeCard(t, favGrid));
    }
  }

  function makeCard(tool, target) {
    const index = tools.indexOf(tool);
    const card = document.createElement("article");
    card.className = "card";
    const on = favorites.includes(index);
    card.innerHTML = `
      <button class="star ${on ? "on" : ""}" aria-label="Favorite">${on ? "★" : "☆"}</button>
      <div class="icon">${tool[1]}</div>
      <h3>${escapeHTML(tool[0])}</h3>
      <p>${escapeHTML(tool[3])}</p>`;
    card.addEventListener("click", e => {
      if (!e.target.closest(".star")) openTool(tool);
    });
    card.querySelector(".star").addEventListener("click", e => {
      e.stopPropagation();
      const pos = favorites.indexOf(index);
      if (pos >= 0) favorites.splice(pos, 1);
      else favorites.push(index);
      localStorage.setItem("saimFavs", JSON.stringify(favorites));
      render();
    });
    target.appendChild(card);
  }

  function focusCategory(category) {
    active = category;
    document.querySelectorAll(".chip").forEach(b => b.classList.toggle("active", b.textContent === category));
    $("search").value = "";
    render();
    $("tools").scrollIntoView({behavior:"smooth"});
  }
  window.focusCategory = focusCategory;

  categories.forEach(category => {
    const button = document.createElement("button");
    button.className = "chip" + (category === "All" ? " active" : "");
    button.textContent = category;
    button.addEventListener("click", () => {
      active = category;
      document.querySelectorAll(".chip").forEach(b => b.classList.toggle("active", b === button));
      render();
    });
    $("chips").appendChild(button);
  });

  $("search").addEventListener("input", render);
  $("close").addEventListener("click", closeTool);
  document.querySelector(".shade").addEventListener("click", closeTool);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeTool(); });

  /* ---------- Student tools ---------- */
  function gpa() {
    return `<p>Enter one course per line as <b>grade points, credits</b>.</p>
      <textarea id="gpaRows" rows="7" placeholder="3.7, 3&#10;4.0, 4&#10;3.3, 3"></textarea>
      <button class="calc-btn" onclick="window.gpaCalc()">Calculate GPA</button>${output()}`;
  }
  window.gpaCalc = () => {
    const rows = value("gpaRows").split(/\n/).map(line => line.split(",").map(Number))
      .filter(r => r.length === 2 && Number.isFinite(r[0]) && Number.isFinite(r[1]) && r[1] > 0);
    const credits = rows.reduce((s,r) => s+r[1], 0);
    const points = rows.reduce((s,r) => s+r[0]*r[1], 0);
    showResult(credits ? `GPA: ${(points/credits).toFixed(2)}\nCredits: ${credits}` : "Add rows like 3.7, 3");
  };

  function gradeNeeded() {
    return input("current","Current grade %")+input("target","Target final grade %")+input("finalWeight","Final exam weight %")+
      `<button class="calc-btn" onclick="window.gradeCalc()">Calculate</button>${output()}`;
  }
  window.gradeCalc = () => {
    const current = num("current"), target = num("target"), weight = num("finalWeight")/100;
    if (![current,target,weight].every(Number.isFinite) || weight <= 0 || weight > 1) return showResult("Enter valid numbers. Final weight must be 1–100%.");
    const needed = (target - current*(1-weight))/weight;
    showResult(`You need ${needed.toFixed(2)}% on the final.`);
  };

  function assignmentPlanner() {
    return `<textarea id="assignments" rows="8" placeholder="Math homework | tomorrow&#10;Science project | Friday&#10;Read chapter 4 | Monday"></textarea>
      <button class="calc-btn" onclick="window.planAssignments()">Organize</button>${output()}`;
  }
  window.planAssignments = () => {
    const lines = value("assignments").split(/\n/).map(s=>s.trim()).filter(Boolean);
    showResult(lines.length ? lines.map((s,i)=>`${i+1}. ${s}`).join("\n") : "Add assignments first.");
  };

  function flashcards() {
    return `<p>Enter <b>question | answer</b>, one per line.</p>
      <textarea id="cards" rows="7" placeholder="Capital of France | Paris&#10;2 + 2 | 4"></textarea>
      <button class="calc-btn" onclick="window.startFlashcards()">Start</button><div id="fc"></div>`;
  }
  window.startFlashcards = () => {
    const cards = value("cards").split(/\n/).map(x=>x.split("|")).filter(x=>x.length>=2);
    if (!cards.length) return toast("Add at least one flashcard");
    let index = 0;
    const draw = () => {
      $("fc").innerHTML = `<div class="flashcard" onclick="this.classList.toggle('flip')">
        <b>${escapeHTML(cards[index][0])}</b><span>Tap to reveal answer</span><em>${escapeHTML(cards[index][1])}</em>
      </div><div class="timer-actions">
        <button id="prevCard">← Previous</button><button id="nextCard">Next →</button></div>`;
      $("prevCard").onclick=()=>{index=(index-1+cards.length)%cards.length;draw()};
      $("nextCard").onclick=()=>{index=(index+1)%cards.length;draw()};
    };
    draw();
  };

  function studyBreak() {
    return `<p>Try 25 minutes of focus followed by a 5-minute screen break.</p>
      <button class="calc-btn" onclick="window.openCountdown(300)">Start 5-minute break</button>`;
  }

  /* ---------- Voice / accessibility ---------- */
  function readAloud() {
    return `<textarea id="speakInput" rows="9" placeholder="Paste text here..."></textarea>
      <div class="timer-actions">
        <button onclick="window.readTextAloud()">▶ Read aloud</button>
        <button onclick="window.stopReadAloud()">■ Stop</button>
      </div><small>Uses your browser's built-in speech voice.</small>`;
  }
  window.readTextAloud = () => {
    const text = value("speakInput").trim();
    if (!text) return toast("Enter some text first");
    if (!("speechSynthesis" in window)) return toast("Read aloud is not supported in this browser");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };
  window.stopReadAloud = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  function voiceNotes() {
    const supported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    return `<textarea id="voiceText" rows="8" placeholder="Your spoken words will appear here..."></textarea>
      <div class="timer-actions">
        <button onclick="window.startVoice()">🎙 Start voice</button>
        <button onclick="window.stopVoice()">■ Stop</button>
      </div>
      <small id="voiceStatus">${supported ? "Chrome/Edge speech recognition is available." : "Speech recognition is not available in this browser. Try Chrome or Edge."}</small>`;
  }

  window.startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return toast("Use Chrome or Edge for voice input");
    stopRecognition();
    recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    speechBuffer = value("voiceText");
    speechListening = true;

    recognition.onstart = () => {
      const status = $("voiceStatus");
      if (status) status.textContent = "Listening… speak normally.";
      toast("Listening");
    };
    recognition.onresult = event => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript + " ";
        else interim += transcript;
      }
      const box = $("voiceText");
      if (box) box.value = (speechBuffer + finalText + interim).trim();
      if (finalText) speechBuffer = (speechBuffer + finalText).trimEnd() + " ";
    };
    recognition.onerror = event => {
      const status = $("voiceStatus");
      if (status) status.textContent = `Voice input error: ${event.error}.`;
      if (event.error === "not-allowed") toast("Allow microphone access in your browser");
      else if (event.error === "network") toast("Voice service needs an internet connection");
    };
    recognition.onend = () => {
      speechListening = false;
      const status = $("voiceStatus");
      if (status) status.textContent = "Stopped. Press Start voice to continue.";
    };

    try { recognition.start(); }
    catch { toast("Could not start microphone"); }
  };

  function stopRecognition() {
    if (recognition) {
      try { recognition.stop(); } catch {}
      recognition = null;
    }
    speechListening = false;
  }
  window.stopVoice = () => { stopRecognition(); toast("Voice stopped"); };

  function bigCalculator() {
    return `<input id="bigDisplay" class="big-display" readonly value="0">
      <div class="bigkeys">${["7","8","9","÷","4","5","6","×","1","2","3","−","0",".","C","+"].map(k =>
      `<button onclick="window.bigKey('${k}')">${k}</button>`).join("")}</div>`;
  }
  window.bigKey = key => {
    const display = $("bigDisplay");
    if (!display) return;
    if (key === "C") { display.value = "0"; return; }
    const op = {"÷":"/","×":"*","−":"-"};
    if (op[key]) key = ` ${op[key]} `;
    if (display.value === "0" && /[0-9.]/.test(key)) display.value = key;
    else display.value += key;
    if (/[+\-*/]\s*\d/.test(display.value)) {
      try {
        const result = Function(`"use strict"; return (${display.value})`)();
        if (Number.isFinite(result)) display.value = String(result);
      } catch {}
    }
  };

  function largeReader() {
    return `<textarea id="largeText" rows="8" placeholder="Paste a letter, article or instructions here..."></textarea>
      <button class="calc-btn" onclick="window.showLargeText()">Show large text</button><div id="largeOut" class="large-out"></div>`;
  }
  window.showLargeText = () => { $("largeOut").textContent = value("largeText"); };

  function dailyPlanner() {
    return `<textarea id="dayPlan" rows="9" placeholder="8:00 Breakfast&#10;9:00 Appointment&#10;12:30 Lunch&#10;4:00 Walk"></textarea>
      <button class="calc-btn" onclick="window.makeDailyPlan()">Create checklist</button>${output()}`;
  }
  window.makeDailyPlan = () => showResult(value("dayPlan").split(/\n/).filter(Boolean).map(x=>"☐ "+x).join("\n"));

  /* ---------- Money / math ---------- */
  function calculator() {
    return input("expression","Expression","text","(25*4)+10")+
      `<button class="calc-btn" onclick="window.calculateExpression()">Calculate</button>${output()}`;
  }
  window.calculateExpression = () => {
    const expression = value("expression").trim();
    if (!expression) return showResult("Enter an expression.");
    if (!/^[0-9+*/().%\s-]+$/.test(expression)) return showResult("Use numbers and basic operators only.");
    try {
      const result = Function(`"use strict"; return (${expression})`)();
      if (!Number.isFinite(result)) throw new Error();
      showResult(result);
    } catch { showResult("Invalid expression."); }
  };

  function percentage() {
    return input("percentValue","Number")+input("percentRate","Percentage %")+
      `<button class="calc-btn" onclick="window.calcPercentage()">Calculate</button>${output()}`;
  }
  window.calcPercentage = () => {
    const n=num("percentValue"), p=num("percentRate");
    if (![n,p].every(Number.isFinite)) return showResult("Enter valid numbers.");
    showResult(`${p}% of ${n} = ${(n*p/100).toFixed(2)}`);
  };

  function tipSplit() {
    return input("bill","Bill amount")+input("tipRate","Tip %","number","15")+input("people","People","number","1")+
      `<button class="calc-btn" onclick="window.calcTip()">Calculate</button>${output()}`;
  }
  window.calcTip=()=>{
    const bill=num("bill"), rate=num("tipRate"), people=num("people");
    if (![bill,rate,people].every(Number.isFinite)||bill<0||people<=0) return showResult("Enter valid values.");
    const tip=bill*rate/100,total=bill+tip;
    showResult(`Tip: ${tip.toFixed(2)}\nTotal: ${total.toFixed(2)}\nPer person: ${(total/people).toFixed(2)}`);
  };

  function discount() {
    return input("price","Original price")+input("discountRate","Discount %")+
      `<button class="calc-btn" onclick="window.calcDiscount()">Calculate</button>${output()}`;
  }
  window.calcDiscount=()=>{
    const price=num("price"), rate=num("discountRate");
    if (![price,rate].every(Number.isFinite)) return showResult("Enter valid values.");
    const savings=price*rate/100;
    showResult(`You save: ${savings.toFixed(2)}\nSale price: ${(price-savings).toFixed(2)}`);
  };

  function loan() {
    return input("loanAmount","Loan amount")+input("loanRate","Annual interest %")+input("loanYears","Years")+
      `<button class="calc-btn" onclick="window.calcLoan()">Calculate</button>${output()}`;
  }
  window.calcLoan=()=>{
    const P=num("loanAmount"), annual=num("loanRate"), years=num("loanYears");
    if (![P,annual,years].every(Number.isFinite)||P<=0||years<=0||annual<0) return showResult("Enter valid values.");
    const n=years*12, r=annual/100/12;
    const payment=r===0?P/n:P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
    showResult(`Monthly payment: ${payment.toFixed(2)}\nTotal paid: ${(payment*n).toFixed(2)}`);
  };

  function savings() {
    return input("saveTarget","Savings target")+input("saveMonths","Months");
  }
  // Replace the short template above with a complete one.
  const originalSavings = savings;
  function savingsTool() {
    return input("saveTarget","Savings target")+input("saveMonths","Months")+
      `<button class="calc-btn" onclick="window.calcSavings()">Calculate</button>${output()}`;
  }
  window.calcSavings=()=>{
    const target=num("saveTarget"), months=num("saveMonths");
    if (![target,months].every(Number.isFinite)||target<0||months<=0) return showResult("Enter valid values.");
    showResult(`Save about ${ (target/months).toFixed(2) } per month.`);
  };

  function profit() {
    return input("revenue","Selling price / revenue")+input("cost","Total cost")+
      `<button class="calc-btn" onclick="window.calcProfit()">Calculate</button>${output()}`;
  }
  window.calcProfit=()=>{
    const revenue=num("revenue"), cost=num("cost");
    if (![revenue,cost].every(Number.isFinite)||revenue===0) return showResult("Enter valid values.");
    const profit=revenue-cost;
    showResult(`Profit: ${profit.toFixed(2)}\nMargin: ${(profit/revenue*100).toFixed(2)}%`);
  };

  /* ---------- Conversions ---------- */
  function units() {
    return input("unitValue","Value")+`<label>From<select id="unitFrom"><option>meters</option><option>kilometers</option><option>centimeters</option><option>feet</option><option>miles</option><option>kilograms</option><option>grams</option><option>pounds</option></select></label>
      <label>To<select id="unitTo"><option>meters</option><option>kilometers</option><option>centimeters</option><option>feet</option><option>miles</option><option>kilograms</option><option>grams</option><option>pounds</option></select></label>
      <button class="calc-btn" onclick="window.convertUnits()">Convert</button>${output()}`;
  }
  window.convertUnits=()=>{
    const v=num("unitValue"), from=value("unitFrom"), to=value("unitTo");
    const factors={meters:1,kilometers:1000,centimeters:.01,feet:.3048,miles:1609.344,kilograms:1,grams:.001,pounds:.45359237};
    const length=["meters","kilometers","centimeters","feet","miles"], mass=["kilograms","grams","pounds"];
    if (!Number.isFinite(v) || !factors[from] || !factors[to] || (length.includes(from)!==length.includes(to))) return showResult("Choose compatible units.");
    showResult((v*factors[from]/factors[to]).toFixed(6));
  };

  function temperature() {
    return input("tempValue","Value")+`<label>From<select id="tempFrom"><option>Celsius</option><option>Fahrenheit</option><option>Kelvin</option></select></label>
      <label>To<select id="tempTo"><option>Celsius</option><option>Fahrenheit</option><option>Kelvin</option></select></label>
      <button class="calc-btn" onclick="window.convertTemperature()">Convert</button>${output()}`;
  }
  window.convertTemperature=()=>{
    const v=num("tempValue"), from=value("tempFrom"), to=value("tempTo");
    if (!Number.isFinite(v)) return showResult("Enter a temperature.");
    let c=from==="Celsius"?v:from==="Fahrenheit"?(v-32)*5/9:v-273.15;
    const result=to==="Celsius"?c:to==="Fahrenheit"?c*9/5+32:c+273.15;
    showResult(result.toFixed(2));
  };

  function timeConverter() {
    return input("timeValue","Value")+`<label>From<select id="timeFrom"><option>seconds</option><option>minutes</option><option>hours</option></select></label>
      <label>To<select id="timeTo"><option>seconds</option><option>minutes</option><option>hours</option></select></label>
      <button class="calc-btn" onclick="window.convertTime()">Convert</button>${output()}`;
  }
  window.convertTime=()=>{
    const v=num("timeValue"), from=value("timeFrom"), to=value("timeTo");
    const factor={seconds:1,minutes:60,hours:3600};
    if (!Number.isFinite(v)) return showResult("Enter a number.");
    showResult((v*factor[from]/factor[to]).toFixed(4));
  };

  /* ---------- Dates ---------- */
  function dateDifference() {
    return `<label>Start<input id="dateStart" type="date"></label><label>End<input id="dateEnd" type="date"></label>
      <button class="calc-btn" onclick="window.calcDateDifference()">Count days</button>${output()}`;
  }
  window.calcDateDifference=()=>{
    const a=value("dateStart"), b=value("dateEnd");
    if (!a||!b) return showResult("Choose both dates.");
    showResult(`${Math.round(Math.abs(new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/86400000)} days`);
  };

  function addDays() {
    return `<label>Date<input id="addDateBase" type="date"></label>${input("addDaysValue","Days (negative = past)")}
      <button class="calc-btn" onclick="window.calculateAddedDate()">Calculate</button>${output()}`;
  }
  window.calculateAddedDate=()=>{
    const base=value("addDateBase"), days=num("addDaysValue");
    if (!base||!Number.isFinite(days)) return showResult("Enter a date and number of days.");
    const d=new Date(base+"T00:00:00"); d.setDate(d.getDate()+days);
    showResult(d.toLocaleDateString());
  };

  function ageCalculator() {
    return `<label>Birth date<input id="birthDate" type="date"></label><button class="calc-btn" onclick="window.calculateAge()">Calculate</button>${output()}`;
  }
  window.calculateAge=()=>{
    const raw=value("birthDate"); if(!raw) return showResult("Choose a birth date.");
    const birth=new Date(raw+"T00:00:00"), now=new Date();
    if (birth>now) return showResult("Birth date cannot be in the future.");
    let years=now.getFullYear()-birth.getFullYear();
    const beforeBirthday=new Date(now.getFullYear(),birth.getMonth(),birth.getDate())>now;
    if(beforeBirthday) years--;
    showResult(`Age: ${years} years`);
  };

  /* ---------- Timers ---------- */
  function countdown() {
    return `<div class="timer" id="countdownClock">05:00</div>
      <div class="timer-actions"><button onclick="window.startCountdown()">Start</button><button onclick="window.pauseCountdown()">Pause</button><button onclick="window.resetCountdown()">Reset</button></div>`;
  }
  window.openCountdown=seconds=>{ countdownSeconds=seconds; openTool(tools.find(t=>t[0]==="Countdown Timer")); setTimeout(updateCountdown,30); };
  function updateCountdown(){const c=$("countdownClock");if(c)c.textContent=`${String(Math.floor(countdownSeconds/60)).padStart(2,"0")}:${String(countdownSeconds%60).padStart(2,"0")}`;}
  window.startCountdown=()=>{clearInterval(countdownId);countdownId=setInterval(()=>{if(countdownSeconds<=0){clearInterval(countdownId);toast("Time is up");return;}countdownSeconds--;updateCountdown()},1000)};
  window.pauseCountdown=()=>clearInterval(countdownId);
  window.resetCountdown=()=>{clearInterval(countdownId);countdownSeconds=300;updateCountdown()};

  function stopwatch() {
    return `<div class="timer" id="stopwatchClock">00:00.0</div>
      <div class="timer-actions"><button onclick="window.startStopwatch()">Start</button><button onclick="window.pauseStopwatch()">Pause</button><button onclick="window.resetStopwatch()">Reset</button></div>`;
  }
  function updateStopwatch(){const c=$("stopwatchClock");if(!c)return;const x=stopwatchElapsed; c.textContent=`${String(Math.floor(x/60000)).padStart(2,"0")}:${String(Math.floor(x/1000)%60).padStart(2,"0")}.${Math.floor(x/100)%10}`;}
  window.startStopwatch=()=>{clearInterval(stopwatchId);stopwatchStart=Date.now()-stopwatchElapsed;stopwatchId=setInterval(()=>{stopwatchElapsed=Date.now()-stopwatchStart;updateStopwatch()},50)};
  window.pauseStopwatch=()=>{clearInterval(stopwatchId)};
  window.resetStopwatch=()=>{clearInterval(stopwatchId);stopwatchElapsed=0;updateStopwatch()};

  /* ---------- Work / study ---------- */
  function workHours() {
    return input("workStart","Start time","time")+input("workEnd","End time","time")+input("workBreak","Break minutes","number","30")+
      `<button class="calc-btn" onclick="window.calculateWorkHours()">Calculate</button>${output()}`;
  }
  window.calculateWorkHours=()=>{
    const start=value("workStart"), end=value("workEnd"), br=num("workBreak");
    if(!start||!end||!Number.isFinite(br)) return showResult("Enter start, end and break.");
    const a=new Date(`2000-01-01T${start}:00`), b=new Date(`2000-01-01T${end}:00`);
    if(b<a)b.setDate(b.getDate()+1);
    const hours=((b-a)/60000-br)/60;
    showResult(`${Math.max(0,hours).toFixed(2)} hours`);
  };

  function hourlyPay() {
    return input("payHours","Hours")+input("payRate","Hourly rate")+
      `<button class="calc-btn" onclick="window.calculatePay()">Calculate</button>${output()}`;
  }
  window.calculatePay=()=>{
    const h=num("payHours"), r=num("payRate");
    if(![h,r].every(Number.isFinite)) return showResult("Enter valid numbers.");
    showResult(`Estimated pay: ${(h*r).toFixed(2)}`);
  };

  function pomodoro(){return `<p>Start with a 25-minute focus block.</p><button class="calc-btn" onclick="window.openCountdown(1500)">Start 25-minute focus</button>`;}
  function studyPlan(){return input("studyMinutes","Study minutes")+input("studySessions","Number of sessions","number","4")+`<button class="calc-btn" onclick="window.calculateStudyPlan()">Plan</button>${output()}`;}
  window.calculateStudyPlan=()=>{const total=num("studyMinutes"),sessions=num("studySessions");if(![total,sessions].every(Number.isFinite)||sessions<=0)return showResult("Enter valid values.");showResult(`About ${(total/sessions).toFixed(0)} minutes per session.`)};

  /* ---------- Writing ---------- */
  function wordCounter(){return `<textarea id="wordText" rows="8" placeholder="Paste your text..."></textarea><button class="calc-btn" onclick="window.countWords()">Count</button>${output()}`;}
  window.countWords=()=>{const s=value("wordText").trim();showResult(`${s?s.split(/\s+/).length:0} words\n${s.length} characters\n${(s.match(/[.!?]+/g)||[]).length} sentences`)};

  function caseConverter(){return `<textarea id="caseText" rows="7"></textarea><button class="calc-btn" onclick="window.convertCase('upper')">UPPERCASE</button><button class="calc-btn" onclick="window.convertCase('lower')">lowercase</button><button class="calc-btn" onclick="window.convertCase('title')">Title Case</button>${output()}`;}
  window.convertCase=(mode)=>{const s=value("caseText");let out=s;if(mode==="upper")out=s.toUpperCase();if(mode==="lower")out=s.toLowerCase();if(mode==="title")out=s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());showResult(out)};

  function textCleaner(){return `<textarea id="cleanTextInput" rows="7"></textarea><button class="calc-btn" onclick="window.cleanTextNow()">Clean text</button>${output()}`;}
  window.cleanTextNow=()=>showResult(value("cleanTextInput").replace(/[ \t]+/g," ").replace(/\n\s*\n+/g,"\n").trim());

  function readability(){return `<textarea id="readText" rows="8"></textarea><button class="calc-btn" onclick="window.checkReadability()">Check</button>${output()}`;}
  window.checkReadability=()=>{const s=value("readText").trim(),words=s?s.split(/\s+/).length:0,sentences=Math.max(1,(s.match(/[.!?]+/g)||[]).length);showResult(`Words: ${words}\nSentences: ${sentences}\nAverage words/sentence: ${(words/sentences).toFixed(1)}`)};

  /* ---------- Digital ---------- */
  function jsonFormatter(){return `<textarea id="jsonText" rows="9" placeholder='{"name":"SaimWebs"}'></textarea><button class="calc-btn" onclick="window.formatJSON()">Format</button>${output()}`;}
  window.formatJSON=()=>{try{showResult(JSON.stringify(JSON.parse(value("jsonText")),null,2))}catch{showResult("Invalid JSON.")}};

  function urlEncoder(){return `<textarea id="urlText" rows="7"></textarea><button class="calc-btn" onclick="window.encodeURL()">Encode URL</button>${output()}`;}
  window.encodeURL=()=>showResult(encodeURIComponent(value("urlText")));

  function base64Encoder(){return `<textarea id="base64Text" rows="7"></textarea><button class="calc-btn" onclick="window.encodeBase64()">Encode Base64</button>${output()}`;}
  window.encodeBase64=()=>{try{showResult(btoa(unescape(encodeURIComponent(value("base64Text")))))}catch{showResult("Could not encode this text.")}};

  function passwordGenerator(){return input("passwordLength","Length","number","16")+`<button class="calc-btn" onclick="window.generatePassword()">Generate & copy</button>${output()}`;}
  window.generatePassword=()=>{
    const length=Math.min(64,Math.max(8,Math.floor(num("passwordLength")||16)));
    const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-";
    let pass="";
    const random=window.crypto?.getRandomValues;
    if(random){const arr=new Uint32Array(length);window.crypto.getRandomValues(arr);for(let i=0;i<length;i++)pass+=chars[arr[i]%chars.length]}
    else for(let i=0;i<length;i++)pass+=chars[Math.floor(Math.random()*chars.length)];
    showResult(pass);
    navigator.clipboard?.writeText(pass).catch(()=>{});
  };

  function qrCode(){return `<label>Text or URL<input id="qrText" placeholder="https://example.com"></label><button class="calc-btn" onclick="window.makeQR()">Create QR</button><div class="result" id="result">QR will appear here.</div>`;}
  window.makeQR=()=>{const text=value("qrText").trim();if(!text)return showResult("Enter text or a URL.");const result=$("result");result.innerHTML=`<img alt="QR code" width="220" height="220" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(text)}">`;};

  /* ---------- Planning ---------- */
  let groceries=loadJSON("groceries",[]);
  function groceryList(){return `<input id="groceryInput" placeholder="Add item"><button class="calc-btn" onclick="window.addGrocery()">Add</button><div class="result" id="groceryList">${groceries.map(x=>"☐ "+escapeHTML(x)).join("\n")}</div>`;}
  window.addGrocery=()=>{const item=value("groceryInput").trim();if(!item)return;groceries.push(item);localStorage.setItem("groceries",JSON.stringify(groceries));const box=$("groceryList");if(box)box.textContent=groceries.map(x=>"☐ "+x).join("\n");$("groceryInput").value=""};

  function taskChecklist(){return `<textarea id="taskText" rows="8" placeholder="One task per line"></textarea><button class="calc-btn" onclick="window.makeChecklist()">Create checklist</button>${output()}`;}
  window.makeChecklist=()=>showResult(value("taskText").split(/\n/).filter(Boolean).map(x=>"☐ "+x).join("\n"));

  function notes(){return `<textarea id="noteText" rows="11" placeholder="Write a note...">${escapeHTML(localStorage.getItem("saimNote")||"")}</textarea><button class="calc-btn" onclick="window.saveNote()">Save note</button>${output()}`;}
  window.saveNote=()=>{localStorage.setItem("saimNote",value("noteText"));showResult("Saved locally on this device.")};

  function decisionList(){return `<textarea id="optionsText" rows="7" placeholder="One option per line"></textarea><button class="calc-btn" onclick="window.chooseOption()">Choose one</button>${output()}`;}
  window.chooseOption=()=>{const a=value("optionsText").split(/\n/).map(x=>x.trim()).filter(Boolean);showResult(a.length?a[Math.floor(Math.random()*a.length)]:"Add options first.")};

  /* ---------- Design / home ---------- */
  function colorPicker(){return `<input id="colorInput" type="color" value="#00cfe8"><button class="calc-btn" onclick="window.copyColor()">Copy HEX</button>${output("#00cfe8")}`;}
  window.copyColor=()=>{const c=value("colorInput");navigator.clipboard?.writeText(c).catch(()=>{});showResult(c)};

  function gradientGenerator(){return `<label>Color 1<input id="gradientOne" type="color" value="#00cfe8"></label><label>Color 2<input id="gradientTwo" type="color" value="#007caa"></label><button class="calc-btn" onclick="window.makeGradient()">Create</button>${output()}`;}
  window.makeGradient=()=>{const g=`linear-gradient(135deg,${value("gradientOne")},${value("gradientTwo")})`;const result=$("result");result.style.background=g;result.textContent=g;toast("Gradient ready")};

  function fuelCost(){return input("tripDistance","Distance (km)")+input("fuelEfficiency","Vehicle efficiency (km/L)")+input("fuelPrice","Fuel price per L")+`<button class="calc-btn" onclick="window.calculateFuel()">Calculate</button>${output()}`;}
  window.calculateFuel=()=>{const d=num("tripDistance"),e=num("fuelEfficiency"),p=num("fuelPrice");if(![d,e,p].every(Number.isFinite)||e<=0)return showResult("Enter valid values.");showResult(`Estimated fuel cost: ${(d/e*p).toFixed(2)}`)};

  function electricityCost(){return input("applianceWatts","Appliance watts")+input("hoursPerDay","Hours per day")+input("daysPerMonth","Days per month","number","30")+input("electricPrice","Price per kWh")+`<button class="calc-btn" onclick="window.calculateElectricity()">Calculate</button>${output()}`;}
  window.calculateElectricity=()=>{const w=num("applianceWatts"),h=num("hoursPerDay"),d=num("daysPerMonth"),p=num("electricPrice");if(![w,h,d,p].every(Number.isFinite))return showResult("Enter valid values.");const kwh=w/1000*h*d;showResult(`Estimated use: ${kwh.toFixed(2)} kWh/month\nEstimated cost: ${(kwh*p).toFixed(2)}`)};

  /* Theme / easy reading: keep the requested premium white UI. */
  $("themeBtn").addEventListener("click",()=>toast("Premium white mode is on"));
  $("accessBtn").addEventListener("click",()=>{
    document.body.classList.toggle("easy-read");
    localStorage.setItem("easyRead",document.body.classList.contains("easy-read")?"1":"0");
    toast(document.body.classList.contains("easy-read")?"Easy reading on":"Easy reading off");
  });
  if(localStorage.getItem("easyRead")==="1")document.body.classList.add("easy-read");

  function toast(message){
    const t=$("toast"); if(!t)return;
    t.textContent=message;t.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer=setTimeout(()=>t.classList.remove("show"),1400);
  }

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}
  }),{threshold:.12});
  document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));

  render();
})();
