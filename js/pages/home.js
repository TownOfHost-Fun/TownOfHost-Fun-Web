import {
  getSite, onSite, escapeHtml, escapeAttr
} from "../shared/site.js";

if (location.search.length > 1) {
  location.replace("/support" + location.search);
}

const releasesList = document.getElementById("releases-list");
const countdownEl = document.getElementById("release-countdown");
const releaseNote = document.getElementById("release-note");

function updateReleaseCountdown(now = new Date()) {
  if (!countdownEl) return;

  const releaseDate = Date.UTC(2027, 0, 1);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.ceil((releaseDate - today) / 86400000);
  if (days <= 0) {
    releaseNote?.remove();
    return;
  }

  countdownEl.textContent = `${days}日`;
  countdownEl.setAttribute("aria-label", `${days}日`);
}

updateReleaseCountdown();

async function loadReleases() {
  if (!releasesList) return;
  const site = getSite();
  releasesList.innerHTML = `<div class="empty-state">読み込み中...</div>`;
  try {
    const res = await fetch(`https://api.github.com/repos/${site.github_owner}/${site.github_repo}/releases?per_page=5`);
    if (!res.ok) throw new Error(`GitHub API status ${res.status}`);

    const releases = await res.json();
    if (!Array.isArray(releases) || releases.length === 0) {
      releasesList.innerHTML = `<div class="empty-state">リリースはまだありません</div>`;
      return;
    }

    releasesList.innerHTML = releases.map(r => `
      <div class="release-card">
        <div>
          <div class="tag">${escapeHtml(r.tag_name || r.name || "unknown")}</div>
          <div class="date">${r.published_at ? new Date(r.published_at).toLocaleString("ja-JP") : ""}</div>
        </div>
        <a class="btn secondary" href="${escapeAttr(r.html_url)}" target="_blank" rel="noopener">詳細を見る</a>
      </div>
    `).join("");
  } catch (e) {
    console.error(e);
    releasesList.innerHTML = `
      <div class="empty-state">
        リリース情報を取得できませんでした。<br>
        <a href="${escapeAttr(getSite().links.github)}/releases" target="_blank" rel="noopener">GitHubで直接確認する</a>
      </div>`;
  }
}

onSite((site) => {
  loadReleases();
});

document.getElementById("reload-releases")?.addEventListener("click", loadReleases);
