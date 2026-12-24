# 15. adım: komisyonun yönettiği kurallar (GR-80, GR-81, GR-82) — tasarım

Tarih: 24.12.2026 · Onay: kullanıcı ("önerilerle onayla")

## Kararlar

1. **Onay:** takvim değişikliği önce taslaktır; "Onayla ve yayımla" ile yürürlüğe girer. Değişikliği yapan üye de onaylayabilir; kim yaptıysa `audit_logs`'a yazılır.
2. **Maddeler:** panelden açma/kapama ve başlık. Kuralın kendisi resmî belgeden gelir ve kodda kalır; yeni madde eklenmez. Madde 0 kapatılamaz.
3. **Takvim eksikliğinden dönen başvurular:** yayımlamadan sonra komisyona listelenir, her birinde "Yeniden denetle" vardır; kendiliğinden denetlenmez (Gemini kotası).
4. **Demo:** demo komisyon değiştirebilir, yalnızca demo birimi etkilenir; "yeniden kur" sıfırlar. Demoda dosya yüklenmez.
5. **İki PR:** (a) GR-80 takvim, (b) GR-81 form sürümleri ve GR-82 maddeler (denetim servisi de değişir).

## (a) Takvim

- `academic_calendar` ve `holidays` birim bazına alınır (FO-09); migration var olan satırları her birime kopyalar.
- Taslak, birim başına tek satırdır (`calendar_drafts`: bütün takvimin JSON'u ve sürüm sayacı). Yayımlanınca tabloların o birime ait satırları değiştirilir.
- Kurallar saf: `src/lib/takvim-taslagi.ts` (doğrulama, fark, uyarılar).
- Seed yalnızca takvimi boş birimi doldurur; komisyonun girdiği takvim ezilmez.
- İsteğe bağlı ayar `staj.defter_son_teslim`; kaynaklar çeliştiği için boş gelir (GR-47 sayacı yapılmaz).

## (b) Form sürümleri ve maddeler

- Evrak başına sürümler: dosya, yürürlükte/pasif, EK-1'de başlık kutusunun beş değeri. Denetim isteği yürürlükteki sürümleri taşır; talimat bunlardan kurulur. Karar modelde kalır (kural belgesi, madde 25). Bugünkü iki sürümle talimat metni aynıdır.
- Kural seti birim bazında ve sürümlüdür; her yayımlama yeni sürüm yazar. Kapalı madde servise gönderilmez, denetlenmez.
