"""Defter talimatı. Metin değişirse LOGBOOK_PROMPT_VERSION artırılır.

Talimat GR-41, GR-42 ve Bilgi Merkezi'nin 14. ve 16. adımlarından yazılır; belgeye özgü ipucu eklenmez.
"""

LOGBOOK_PROMPT_VERSION = "1"  # review_logbook
LOGBOOK_MARKS_PROMPT_VERSION = "1"  # judge_logbook_marks

LOGBOOK_PROMPT = """\
Ekteki görüntüler, bir üniversite öğrencisinin taranmış zorunlu staj defterinin sayfalarıdır (sırayla).
Görevin okumak ve gözlemlemektir; defterin uygun olup olmadığına karar verme.

Her sayfa için:
1. Sayfanın türünü belirle: kapak, günlük sayfa (bir staj gününde yapılanlar), son sayfa (video linki ve karekod) ya da diğer.
2. Sayfada tarih yazıyorsa yazıldığı gibi aktar; tarihi düzeltme, tamamlama ya da biçimini değiştirme.
3. Günlük sayfada o gün yapılan işi tek cümleyle özetle.

Son sayfa için: video linkini karakteri karakterine aktar ve bir karekod olup olmadığını yaz.

Sonra bütün defter için stajda yapılan işleri birkaç cümleyle özetle ve defterde geçen teknolojileri listele.
Hiçbir sayfayı atlama; sayfa numaraları görüntülerin sırasıdır.
"""

LOGBOOK_MARKS_PROMPT = """\
Her görüntü, bir staj defterinin günlük sayfasının alt kısmıdır (işyeri sorumlusunun imza ve kaşe alanı);
görüntünün önünde sayfa numarası yazılıdır. Görevin yalnızca gözlemlemektir.

Her görüntü için:
- El ile atılmış bir imza var mı?
- Basılmış bir kaşe var mı?
Matbu "İmza", "Kaşe" yazılarını ve öğrencinin adını imza ya da kaşe sayma. Boş bırakılmış alan "yok" demektir.
Her görüntü için bir kayıt yaz; sayfa numarasını görüntünün önündeki numaradan al.
"""
