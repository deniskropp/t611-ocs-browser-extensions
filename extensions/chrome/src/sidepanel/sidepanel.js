function render(rows) {
  var host = document.getElementById("indexResults");
  host.innerHTML = "";
  (rows || []).forEach(function (row) {
    var item = document.createElement("div");
    item.className = "item";
    var title = document.createElement("strong");
    title.textContent = row.title || row.host || "untitled";
    var meta = document.createElement("div");
    meta.textContent = (row.host || "") + " · " + ((row.headers || []).join(", ") || "no headers");
    item.appendChild(title);
    item.appendChild(meta);
    host.appendChild(item);
  });
}

function query() {
  chrome.runtime.sendMessage({
    type: "ocs-index-query",
    query: document.getElementById("indexQuery").value
  }, function (response) {
    render(response && response.rows);
  });
}

document.getElementById("indexQuery").addEventListener("input", query);
query();
