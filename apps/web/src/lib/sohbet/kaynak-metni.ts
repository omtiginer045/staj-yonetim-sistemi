// data/kaynaklar/*.md dosyalarını chatbot kaynak parçalarına ayırır (saf; seed kullanır). Her "## başlık (s. N)"
// bir parçadır; N, PDF'teki sayfa numarasıdır (bağlantı #page=N). HTML yorumları (kaynak notu) atılır.

export type SourceSection = { title: string; page: number | null; text: string };

export function parseSourceMarkdown(markdown: string): SourceSection[] {
  const body = markdown.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n");
  const sections: SourceSection[] = [];
  for (const block of body.split(/^## /m).slice(1)) {
    const newline = block.indexOf("\n");
    const heading = (newline === -1 ? block : block.slice(0, newline)).trim();
    const text = (newline === -1 ? "" : block.slice(newline + 1)).trim();
    const match = /^(.*?)\s*\(s\.\s*(\d+)\)$/.exec(heading);
    if (!text) continue;
    sections.push({ title: match ? match[1] : heading, page: match ? Number(match[2]) : null, text });
  }
  return sections;
}
