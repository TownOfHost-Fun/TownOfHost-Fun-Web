import { getSite, onSite, escapeHtml, escapeAttr } from "../shared/site.js";

const latestEl = document.getElementById("latest-release");
const historyEl = document.getElementById("release-history");

function pickAsset(release) {
  const assets = Array.isArray(release.assets) ? release.assets : [];
  return assets.find(a => /\.zip$/i.test(a.name)) || assets[0] || null;
}

function formatSize(bytes) {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function renderLatest(release) {
  const site = getSite();
  const asset = pickAsset(release);
  const when = release.published_at
    ? new Date(release.published_at).toLocaleDateString("ja-JP")
    : "";

  const button = asset
    ? `<a class="btn" href="${escapeAttr(asset.browser_download_url)}">
         ${escapeHtml(release.tag_name || "最新版")} をダウンロード
       </a>
       <span class="field-note">${escapeHtml(asset.name)}（${formatSize(asset.size)}）</span>`
    : `<a class="btn" href="${escapeAttr(release.html_url)}" target="_blank" rel="noopener">GitHubで入手する</a>`;

  latestEl.innerHTML = `
    <div class="dl-head">
      <div>
        <div class="dl-kicker">最新版</div>
        <div class="dl-tag">${escapeHtml(release.tag_name || release.name || "unknown")}</div>
        <div class="section-sub">${escapeHtml(when)} 公開${release.prerelease ? "・テスト版" : ""}</div>
      </div>
      <div class="dl-action">${button}</div>
    </div>
    ${release.body ? `<div class="dl-notes doc-body">${DOMPurify.sanitize(marked.parse(release.body.trim(), { gfm: true, breaks: false }))}</div>` : ""}
    <p class="doc-note">
      <a href="${escapeAttr(release.html_url)}" target="_blank" rel="noopener">GitHubのリリースページ</a>
      ・
      <a href="${escapeAttr(site.links.github)}/releases" target="_blank" rel="noopener">すべてのリリース</a>
    </p>`;
}

function renderComingSoon() {
  const site = getSite();
  latestEl.innerHTML = `
    <div class="dl-head">
      <div>
        <div class="dl-kicker">準備中</div>
        <div class="dl-tag">まだ公開されていません</div>
        <div class="section-sub">最初のリリースが出ると、ここに自動で表示されます</div>
      </div>
    </div>
    <p class="doc-note">
      公開までしばらくお待ちください。最新情報はTwitter(X)でご確認ください。
      <a href="${escapeAttr(site.links.twitter)}" target="_blank" rel="noopener">Twitter(X)アカウント</a>
    </p>`;
  historyEl.innerHTML = `<div class="empty-state">リリースはまだありません</div>`;
}

async function loadReleases() {
  const site = getSite();
  try {
    const res = await fetch(`https://api.github.com/repos/${site.github_owner}/${site.github_repo}/releases?per_page=20`);
    if (!res.ok) throw new Error(`GitHub API status ${res.status}`);

    const releases = await res.json();
    if (!Array.isArray(releases) || releases.length === 0) {
      renderComingSoon();
      return;
    }

    renderLatest(releases[0]);

    const rest = releases.slice(1);
    historyEl.innerHTML = rest.length === 0
      ? `<div class="empty-state">過去のリリースはまだありません</div>`
      : rest.map(r => {
        const asset = pickAsset(r);
        const when = r.published_at ? new Date(r.published_at).toLocaleDateString("ja-JP") : "";
        return `
          <div class="release-card">
            <div>
              <div class="tag">${escapeHtml(r.tag_name || r.name || "unknown")}</div>
              <div class="date">${escapeHtml(when)}${r.prerelease ? "・テスト版" : ""}</div>
            </div>
            <a class="btn secondary" href="${escapeAttr(asset ? asset.browser_download_url : r.html_url)}"
               ${asset ? "" : 'target="_blank" rel="noopener"'}>${asset ? "ダウンロード" : "詳細"}</a>
          </div>`;
      }).join("");
  } catch (err) {
    console.error("リリースを取得できませんでした", err);
    latestEl.innerHTML = `
      <p>リリース情報を取得できませんでした。
      <a href="${escapeAttr(site.links.github)}/releases" target="_blank" rel="noopener">GitHubで直接ご確認ください。</a></p>`;
    historyEl.innerHTML = `<div class="empty-state">取得できませんでした</div>`;
  }
}

onSite((site) => {
  loadReleases();
});
