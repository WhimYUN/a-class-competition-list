const competitions = JSON.parse(document.getElementById("competition-data").textContent);

const statusClass = {
  "已核到2026": "verified",
  "需复核": "review",
  "待新通知": "waiting",
};

const categoryNotes = {
  "创新创业 / 综合": "适合有项目、论文、产品雏形或社会实践积累的团队。",
  "计算机 / AI / 软件": "算法、软件工程、网络安全、系统能力和 AI 应用集中区。",
  "电子 / 通信 / 自动化": "偏硬件、通信、控制与芯片，通常需要实物或工程实现。",
  "机械 / 机器人 / 制造": "强调结构、制造、控制和机器人综合实践。",
  "数学 / 统计 / 建模": "适合建模、数据分析、论文表达与抽象能力强的同学。",
  "土建 / 水利 / 测绘 / 地质": "面向工程空间、建造、测量和资源环境问题。",
  "设计 / 艺术 / 传媒": "适合视觉、产品、交互、数字媒体与创意表达。",
  "医学 / 生命 / 化学": "实验、医学技能、生命科学与化工实践导向。",
  "经管 / 金融 / 商业": "商业模拟、调研、创业、电商、财会金融集中。",
  "外语 / 人文": "外语表达、跨文化传播和中华经典表达。",
  "职业技能": "偏实操技能、职业教育和国际技能竞赛体系。",
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function firstSource(text) {
  const url = String(text || "").match(/https?:\/\/[^\s，。)）]+/)?.[0];
  return url || "";
}

function sourceLink(item) {
  const url = firstSource(item.source);
  return url ? `<a href="${url}" target="_blank" rel="noreferrer">查看来源</a>` : `<p>来源待补</p>`;
}

function byTime(a, b) {
  return a.dateKey.localeCompare(b.dateKey) || a.id - b.id;
}

function groupBy(items, key) {
  return items.reduce((acc, item) => {
    const value = item[key];
    acc[value] ||= [];
    acc[value].push(item);
    return acc;
  }, {});
}

function renderMetrics() {
  document.getElementById("verifiedCount").textContent = competitions.filter((item) => item.statusType === "已核到2026").length;
  document.getElementById("upcomingCount").textContent = competitions.filter((item) => item.timeBucket !== "待新通知").length;
  document.getElementById("categoryCount").textContent = new Set(competitions.map((item) => item.category)).size;
}

function renderTimeline() {
  const order = ["上半年 / 已开始", "暑期 / 秋季", "全年 / 后续", "待新通知"];
  const groups = groupBy(getTimelineItems(), "dynamicBucket");
  const html = order.map((bucket) => {
    const items = groups[bucket] || [];
    const sample = items.slice(0, 6).map((item) => `
      <a class="mini-item" href="${firstSource(item.source)}" target="_blank" rel="noreferrer">
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(item.time)}</span>
      </a>
    `).join("");
    return `
      <article class="time-column">
        <h3>${escapeHtml(bucket)}</h3>
        <span class="time-count">${items.length} 项</span>
        <div class="time-list">${sample}</div>
      </article>
    `;
  }).join("");
  document.getElementById("timeline").innerHTML = html;
}

function getTodayKey() {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function getDynamicBucket(item, todayKey) {
  if (item.statusType === "待新通知") return "待新通知";
  if (item.dateKey < todayKey) return "上半年 / 已开始";
  if (item.dateKey < "2026-10-01") return "暑期 / 秋季";
  return "全年 / 后续";
}

function getTimelineItems() {
  const todayKey = getTodayKey();
  return competitions
    .map((item) => ({ ...item, dynamicBucket: getDynamicBucket(item, todayKey) }))
    .sort(byTime);
}

function renderCategories() {
  const groups = groupBy(competitions, "category");
  const html = Object.entries(groups)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([category, items]) => `
      <article class="category-card">
        <div>
          <h3>${escapeHtml(category)}</h3>
          <p>${escapeHtml(categoryNotes[category] || "综合方向竞赛。")}</p>
        </div>
        <div class="count">${items.length}</div>
      </article>
    `).join("");
  document.getElementById("categoryGallery").innerHTML = html;
}

function renderFeatured() {
  const ids = [24, 27, 29, 45, 52, 68];
  const items = ids.map((id) => competitions.find((item) => item.id === id)).filter(Boolean);
  document.getElementById("featured").innerHTML = items.map((item) => `
    <article class="feature-card">
      <div>
        <span class="number">${item.id}</span>
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.time)}</p>
      </div>
      <div class="tag-row">
        <span class="tag ${statusClass[item.statusType] || ""}">${escapeHtml(item.statusType)}</span>
        <span class="tag">${escapeHtml(item.category)}</span>
      </div>
    </article>
  `).join("");
}

function renderRecent() {
  const todayKey = getTodayKey();

  let recent = competitions
    .filter((item) => item.statusType !== "待新通知" && item.dateKey >= todayKey && item.dateKey < "2027-01-01")
    .sort(byTime)
    .slice(0, 3);

  if (recent.length < 3) {
    const fallback = competitions
      .filter((item) => item.statusType !== "待新通知")
      .sort(byTime)
      .filter((item) => !recent.some((picked) => picked.id === item.id))
      .slice(0, 3 - recent.length);
    recent = recent.concat(fallback);
  }

  document.getElementById("recentList").innerHTML = recent.map((item) => `
    <a class="recent-item" href="${firstSource(item.source)}" target="_blank" rel="noreferrer">
      <span class="idx">${item.id}</span>
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(item.time)}</span>
      </div>
    </a>
  `).join("");
}

function renderCatalog() {
  const groups = groupBy(competitions, "category");
  const categoryOrder = Object.keys(groups).sort((a, b) => {
    const diff = groups[b].length - groups[a].length;
    return diff || a.localeCompare(b, "zh-Hans-CN");
  });

  document.getElementById("catalog").innerHTML = categoryOrder.map((category) => {
    const items = groups[category].sort(byTime);
    return `
      <section class="catalog-group">
        <div class="catalog-header">
          <h3>${escapeHtml(category)}</h3>
          <span>${items.length} 项</span>
        </div>
        <div class="catalog-list">
          ${items.map((item) => `
            <article class="catalog-item">
              <span class="idx">${item.id}</span>
              <div>
                <h4>${escapeHtml(item.name)}</h4>
                <p>${escapeHtml(item.time)}</p>
              </div>
              <p>${escapeHtml(item.team)}</p>
              <div>
                <p>${escapeHtml(item.audience)}</p>
                ${sourceLink(item)}
              </div>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }).join("");
}

renderMetrics();
renderTimeline();
renderCategories();
renderRecent();
renderFeatured();
renderCatalog();
