// Load trades
let trades = JSON.parse(localStorage.getItem("trades")) || [];

const addBtn = document.getElementById("addTradeBtn");
const form = document.getElementById("tradeForm");
const isOption = document.getElementById("isOption");
const optionFields = document.getElementById("optionFields");
const saveBtn = document.getElementById("saveTradeBtn");
const calendar = document.getElementById("calendar");
const dayNames = document.getElementById("dayNames");
const popup = document.getElementById("popup");
const popupDate = document.getElementById("popupDate");
const popupTrades = document.getElementById("popupTrades");
const closePopupBtn = document.getElementById("closePopup");

addBtn.onclick = () => form.classList.toggle("hidden");
isOption.addEventListener("change", e => optionFields.classList.toggle("hidden", !e.target.checked));

saveBtn.onclick = () => {
  const trade = {
    isOption: isOption.checked,
    date: document.getElementById("date").value,
    symbol: document.getElementById("symbol").value.toUpperCase(),
    qty: Number(document.getElementById("qty").value),
    buy: Number(document.getElementById("buy").value),
    sell: Number(document.getElementById("sell").value),
    notes: document.getElementById("notes").value
  };
  if(!trade.date||!trade.symbol||!trade.qty||!trade.buy||!trade.sell){ alert("Fill required fields"); return; }
  if(trade.isOption){
    trade.strike = document.getElementById("strike").value;
    trade.type = document.getElementById("type").value;
    trade.expiry = document.getElementById("expiry").value;
    if(!trade.strike||!trade.type||!trade.expiry){ alert("Fill option fields"); return; }
  }
  trade.pnl = (trade.sell - trade.buy)*trade.qty;
  trades.push(trade);
  localStorage.setItem("trades", JSON.stringify(trades));
  form.classList.add("hidden");
  form.querySelectorAll("input").forEach(i=>i.value="");
  buildDayNames();
  buildCalendar();
  drawChart();
}

// Calendar
function buildDayNames(){
  const names = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  dayNames.innerHTML="";
  names.forEach(n=>{
    const div = document.createElement("div");
    div.textContent = n;
    dayNames.appendChild(div);
  });
}

function buildCalendar(){
  calendar.innerHTML="";
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDay = new Date(year,month,1).getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();

  for(let i=0;i<firstDay;i++) calendar.appendChild(document.createElement("div"));

  for(let d=1; d<=daysInMonth; d++){
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const dayDiv = document.createElement("div");
    dayDiv.className="day";
    dayDiv.innerHTML=`<span>${d}</span>`;

    trades.filter(t=>t.date===dateStr).forEach(t=>{
      const pill = document.createElement("div");
      pill.className="pill";
      pill.textContent=(t.pnl>=0?"+":"")+t.pnl.toFixed(2);
      pill.style.backgroundColor = t.pnl>=0?"#16a34a":"#dc2626";
      pill.onclick = ()=>showPopup(dateStr);
      dayDiv.appendChild(pill);
    });

    trades.filter(t=>t.isOption && t.expiry===dateStr).forEach(t=>{
      const pill = document.createElement("div");
      pill.className="pill";
      pill.textContent=`${t.symbol} ${t.type} ${t.strike}`;
      pill.style.backgroundColor="#8b5cf6";
      pill.onclick = ()=>showPopup(dateStr);
      dayDiv.appendChild(pill);
    });

    calendar.appendChild(dayDiv);
  }
}

// Popup
function showPopup(date){
  const dayTrades = trades.filter(t=>t.date===date || (t.isOption && t.expiry===date));
  popupDate.textContent = date;
  popupTrades.innerHTML = "";
  dayTrades.forEach(t=>{
    const div = document.createElement("div");
    div.style.padding="6px";
    div.style.borderBottom="1px solid #334155";
    div.innerHTML=`<strong>${t.symbol}</strong> (${t.qty})<br>
      Buy:${t.buy} Sell:${t.sell} P/L:${t.pnl.toFixed(2)}<br>
      ${t.notes?`Notes:${t.notes}<br>`:""}
      ${t.isOption?`Option:${t.type} ${t.strike} Exp:${t.expiry}`:""}
    `;
    popupTrades.appendChild(div);
  });
  popup.classList.remove("hidden");
}
closePopupBtn.onclick = ()=>popup.classList.add("hidden");

// Chart
function drawChart(){
  const ctx = document.getElementById("pnlChart").getContext("2d");
  const monthly={};
  trades.forEach(t=>{
    const month=t.date.substring(0,7);
    if(!monthly[month]) monthly[month]={stock:0,option:0};
    if(t.isOption) monthly[month].option+=t.pnl;
    else monthly[month].stock+=t.pnl;
  });
  const labels = Object.keys(monthly).sort();
  const stockData = labels.map(m=>monthly[m].stock);
  const optionData = labels.map(m=>monthly[m].option);

  if(window.chartInstance) window.chartInstance.destroy();
  window.chartInstance = new Chart(ctx,{
    type:'line',
    data:{ labels, datasets:[
      {label:'Stock P/L', data:stockData, borderColor:'#16a34a', fill:false},
      {label:'Option P/L', data:optionData, borderColor:'#8b5cf6', fill:false}
    ] },
    options:{ responsive:true, plugins:{ legend:{ position:'top' } } }
  });
}

buildDayNames();
buildCalendar();
drawChart();
