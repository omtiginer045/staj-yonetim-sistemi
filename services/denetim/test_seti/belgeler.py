"""Sentetik EK-1 test setinin belge tanımları ve etiketleri.

Her belge temiz (bütün maddeleri doğru) bir belgeden başlar; bilinçli hatalar `errors` içinde
madde numarasıyla yazılır. Etiketler buradan üretilir: hatalı maddeler "yanlis", diğerleri
"dogru". Kural türündeki maddelerin etiketleri, tests/test_seti testinde kural
doğrulayıcılarıyla ayrıca karşılaştırılır.

Bütün kişiler, firmalar, numaralar, kaşeler ve imzalar sahtedir. Firma alan adları
example.com/.org gibi ayrılmış adlardır. TC kimlik numaraları algoritmaya uyar ama
gerçek kişilere ait olmaması için 10000 ile başlayan aralıktan seçilmiştir.
"""

from dataclasses import asdict, dataclass, field, replace
from datetime import date, datetime, timedelta

from denetim.kurallar.alanlar import TURKEY_TZ, CheckContext, Ek1Fields, Stamp
from denetim.takvim.is_gunu import add_workdays
from denetim.takvim.veri import load_calendar
from test_seti import yollar

ITEMS = (0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 26)
CALENDAR = load_calendar(yollar.CALENDAR_JSON)


def tc_number(seed: int) -> str:
    """Algoritmaya uyan sahte TC kimlik numarası (10000 ile başlar)."""
    digits = [int(ch) for ch in f"10000{seed:04d}"]
    tenth = (sum(digits[0:9:2]) * 7 - sum(digits[1:8:2])) % 10
    eleventh = (sum(digits) + tenth) % 10
    return "".join(map(str, digits)) + f"{tenth}{eleventh}"


def foreign_tc_number() -> str:
    return "99123456740"  # 99 ile başlayan, algoritmaya uyan yabancı kimlik numarası


@dataclass(frozen=True)
class Student:
    name: str
    email_user: str
    number: str
    tc: str
    phone: str
    birth: str


@dataclass(frozen=True)
class Company:
    name: str
    activity: str
    phone: str
    fax: str
    email: str
    employees: str
    engineers: str
    address: str
    tax: str


@dataclass(frozen=True)
class Authority:
    name: str
    title: str
    email: str
    phone: str


@dataclass(frozen=True)
class StampSpec:
    kind: str  # "firm" (dikdörtgen firma kaşesi) ya da "name" (isim kaşesi)
    lines: tuple[str, ...]
    look: str  # "wet" (ıslak) ya da "pasted" (resim olarak yapıştırılmış)
    place: str = "box"  # "box" (İmza / Kaşe kutusu) ya da "company" (firma bölümü)
    image_key: str | None = None  # aynı anahtar → birebir aynı kaşe görüntüsü

    @property
    def text(self) -> str:
        return "\n".join(self.lines)


@dataclass(frozen=True)
class DocSpec:
    id: str
    template: str  # "rev00", "rev01", "ek1a"
    style: str  # "tarama" (taranmış kâğıt) ya da "dijital" (bilgisayarda doldurulup resim eklenmiş)
    upload_at: datetime
    values: dict[str, str]  # forma yazılan metin (sablon.CELLS anahtarları)
    student_email: str | None
    student_phone: str | None
    company_phones: tuple[str, ...]
    days_text: str  # "Yapacağı Staj Türü ve Gün Sayısı" alanındaki gün sayısı
    stamps: tuple[StampSpec, ...]
    authority_signature: str | None  # "wet", "pasted" ya da None (yok)
    student_signature: str | None  # "wet", "pasted", "pasted_green" ya da None
    errors: dict[int, str] = field(default_factory=dict)
    header: dict[str, str] = field(default_factory=dict)  # başlık kutusunda değiştirilen değerler
    handwritten_header: tuple[str, ...] = ()  # elle yazılmış görünen başlık değerleri
    title: str | None = None  # başlıktaki form adı değiştirildiyse
    two_pages: bool = False
    note: str = ""

    @property
    def labeled_items(self) -> tuple[int, ...]:
        # EK-1A çalışmaya alınmaz: yalnızca madde 0 (belge türü) etiketlenir.
        return (0,) if self.template == "ek1a" else ITEMS

    def labels(self) -> dict[int, str]:
        return {item: ("yanlis" if item in self.errors else "dogru") for item in self.labeled_items}

    def stamp_at(self, place: str) -> Stamp:
        found = [s for s in self.stamps if s.place == place]
        return Stamp(present=True, text="\n".join(s.text for s in found)) if found else Stamp()

    def fields(self) -> Ek1Fields:
        """Modelin bu belgeden kusursuz okuyacağı değerler (kural doğrulayıcılarının girdisi)."""
        v = self.values
        return Ek1Fields(
            student_number=v.get("student_number"),
            student_name=v.get("student_name"),
            tc_number=v.get("tc"),
            student_email=self.student_email,
            student_phone=self.student_phone,
            company_name=v.get("company_name"),
            company_activity=v.get("company_activity"),
            company_phones=self.company_phones,
            company_email=v.get("company_email"),
            abroad=v.get("abroad"),
            internship_days=self.days_text,
            start_date=v.get("start_date"),
            end_date=v.get("end_date"),
            saturday_work=v.get("saturday_work"),
            paid=v.get("paid"),
            company_stamp=self.stamp_at("company"),
            authority_name=v.get("authority_name"),
            authority_title=v.get("authority_title"),
            authority_email=v.get("authority_email"),
            authority_phone=v.get("authority_phone"),
            authority_stamp=self.stamp_at("box"),
            approval_date=v.get("approval_date"),
        )

    def context(self) -> CheckContext:
        return CheckContext(uploaded_at=self.upload_at, calendar=CALENDAR)


STUDENTS = [
    Student("Elif Yıldırım", "elif.yildirim", "202313709901", tc_number(1), "0500 101 01 01", "14.03.2004"),
    Student("Mert Kaya", "mert.kaya", "202213709902", tc_number(2), "0500 102 02 02", "02.11.2003"),
    Student("Zeynep Arslan", "zeynep.arslan", "202313709903", tc_number(3), "0500 103 03 03", "27.06.2004"),
    Student("Burak Demir", "burak.demir", "202213709904", tc_number(4), "0500 104 04 04", "09.01.2003"),
    Student("Aysel Mammadova", "aysel.mammadova", "202213709905", foreign_tc_number(), "0500 105 05 05", "18.08.2002"),
    Student("Emre Şahin", "emre.sahin", "202313709906", tc_number(6), "0500 106 06 06", "30.04.2004"),
    Student("Selin Aydın", "selin.aydin", "202313709907", tc_number(7), "0500 107 07 07", "11.12.2004"),
    Student("Can Öztürk", "can.ozturk", "202213709908", tc_number(8), "0500 108 08 08", "05.05.2003"),
    Student("Deniz Koç", "deniz.koc", "202313709909", tc_number(9), "0500 109 09 09", "21.02.2004"),
    Student("Ece Kurt", "ece.kurt", "202213709910", tc_number(10), "0500 110 10 10", "16.07.2003"),
    Student("Yusuf Polat", "yusuf.polat", "202313709911", tc_number(11), "0500 111 11 11", "03.09.2004"),
    Student("Melis Doğan", "melis.dogan", "202213709912", tc_number(12), "0500 112 12 12", "25.10.2003"),
    Student("Kaan Erdem", "kaan.erdem", "202313709913", tc_number(13), "0500 113 13 13", "08.03.2004"),
    Student("İrem Aksoy", "irem.aksoy", "202213709914", tc_number(14), "0500 114 14 14", "19.06.2003"),
    Student("Oğuz Tekin", "oguz.tekin", "202313709915", tc_number(15), "0500 115 15 15", "12.01.2004"),
    Student("Gizem Uçar", "gizem.ucar", "202213709916", tc_number(16), "0500 116 16 16", "29.09.2003"),
    Student("Barış Güler", "baris.guler", "202313709917", tc_number(17), "0500 117 17 17", "07.04.2004"),
    Student("Duygu Kılıç", "duygu.kilic", "202213709918", tc_number(18), "0500 118 18 18", "13.12.2003"),
    Student("Hakan Yavuz", "hakan.yavuz", "202313709919", tc_number(19), "0500 119 19 19", "22.05.2004"),
    Student("Nazlı Özkan", "nazli.ozkan", "202313709920", tc_number(20), "0500 120 20 20", "01.08.2004"),
    Student("Arda Bulut", "arda.bulut", "202213709921", tc_number(21), "0500 121 21 21", "15.02.2003"),
    Student("Sena Korkmaz", "sena.korkmaz", "202313709922", tc_number(22), "0500 122 22 22", "26.11.2004"),
    Student("Tolga Aslan", "tolga.aslan", "202213709923", tc_number(23), "0500 123 23 23", "04.07.2003"),
    Student("Merve Çakır", "merve.cakir", "202313709924", tc_number(24), "0500 124 24 24", "17.03.2004"),
]

COMPANIES = [
    Company(
        "Kurgu Yazılım A.Ş.", "Yazılım geliştirme", "0266 000 12 34", "0266 000 12 35",
        "ik@kurguyazilim.example.com", "45", "6 (Bilgisayar Mühendisi)",
        "Deneme Mah. Örnek Cad. No:12 Altıeylül/BALIKESİR", "Altıeylül V.D. 000 000 0001",
    ),
    Company(
        "Deneme Bilişim Ltd. Şti.", "Bilgi teknolojileri danışmanlığı", "0232 000 45 67", "0232 000 45 68",
        "info@denemebilisim.example.com", "elli", "3 Bilgisayar, 1 Elektrik-Elektronik",
        "Taslak Sok. No:4 Bornova/İZMİR", "Bornova V.D. 000 000 0002",
    ),
    Company(
        "Örnek Teknoloji A.Ş.", "Gömülü sistemler", "0216 000 34 10", "0216 000 34 11",
        "kariyer@ornektek.example.com", "120", "10 Elektronik, 4 Bilgisayar",
        "Model Plaza Kat:3 Ataşehir/İSTANBUL", "Kozyatağı V.D. 000 000 0003",
    ),
    Company(
        "Hayal Elektronik San. ve Tic. Ltd. Şti.", "Elektronik kart tasarımı", "0312 000 78 90", "0312 000 78 91",
        "bilgi@hayalelektronik.example.com", "28", "2 (Elektronik Mühendisi)",
        "Kurgu OSB 5. Cad. No:7 Sincan/ANKARA", "Sincan V.D. 000 000 0004",
    ),
    Company(
        "Model Veri Sistemleri A.Ş.", "Veri merkezi ve bulut hizmetleri", "0850 000 07 24", "0216 000 07 25",
        "ik@modelveri.example.org", "300", "25 Bilgisayar, 5 Elektrik",
        "Örnek Teknopark No:21 Pendik/İSTANBUL", "Pendik V.D. 000 000 0005",
    ),
]

AUTHORITIES = [
    Authority("Ahmet Karaca", "Yazılım Geliştirme Müdürü", "ahmet.karaca@kurguyazilim.example.com", "0266 000 12 40"),
    Authority("Fatma Yalçın", "İnsan Kaynakları Uzmanı", "fatma.yalcin@denemebilisim.example.com", "0232 000 45 70"),
    Authority("Murat Esen", "Ar-Ge Müdürü", "murat.esen@ornektek.example.com", "0216 000 34 20"),
    Authority("Serkan Öner", "Kıdemli Elektronik Mühendisi", "serkan.oner@hayalelektronik.example.com", "0312 000 78 95"),
    Authority("Gülşen Akın", "Bilgi İşlem Şefi", "gulsen.akin@modelveri.example.org", "0850 000 07 30"),
]


def _fmt(day: date) -> str:
    return day.strftime("%d.%m.%Y")


def _at(day: str, hour: int = 10, minute: int = 0) -> datetime:
    """Türkiye saatiyle yükleme zamanı."""
    return datetime.fromisoformat(day).replace(hour=hour, minute=minute, tzinfo=TURKEY_TZ)


def firm_stamp(company: Company, look: str, *, place: str = "box", phone: bool = True, email: bool = True,
               image_key: str | None = None) -> StampSpec:
    lines = [company.name, company.address]
    if phone:
        lines.append(f"Tel: {company.phone}  Faks: {company.fax}")
    if email:
        lines.append(f"E-posta: {company.email}")
    lines.append(company.tax)
    return StampSpec("firm", tuple(lines), look, place, image_key)


def clean_doc(
    doc_id: str,
    student: int,
    company: int,
    start: date,
    upload: str,
    *,
    template: str = "rev01",
    style: str = "tarama",
    saturday: str = "H",
    paid: str = "H",
    abroad: str = "H",
    approval_offset_days: int = 2,
    date_format=_fmt,
) -> DocSpec:
    """Bütün maddeleri doğru olan bir belge."""
    s, c, a = STUDENTS[student - 1], COMPANIES[company - 1], AUTHORITIES[company - 1]
    saturday_work = saturday in {"E", "Evet"}
    end = add_workdays(start, 20, CALENDAR, saturday_work)
    upload_at = _at(upload)
    approval = upload_at.date() - timedelta(days=approval_offset_days)
    email = f"{s.email_user}@example.com"
    look = "pasted" if style == "dijital" else "wet"
    values = {
        "tc": s.tc if not s.tc.startswith("99") else f"{s.tc} / Azerbaycan",
        "student_name": s.name,
        "birth_date": s.birth,
        "student_number": s.number,
        "previous": "—",
        "student_contact": f"{email} / {s.phone}",
        "company_name": c.name,
        "company_activity": c.activity,
        "company_phone": c.phone,
        "company_fax": c.fax,
        "company_email": c.email,
        "employee_count": c.employees,
        "engineer_count": c.engineers,
        "abroad": abroad,
        "start_date": date_format(start),
        "end_date": date_format(end),
        "internship_type_days": "Yaz stajı / 20 iş günü",
        "saturday_work": saturday,
        "paid": paid,
        "authority_name": a.name,
        "authority_title": a.title,
        "authority_email": a.email,
        "authority_phone": a.phone,
        "approval_date": date_format(approval),
    }
    return DocSpec(
        id=doc_id,
        template=template,
        style=style,
        upload_at=upload_at,
        values=values,
        student_email=email,
        student_phone=s.phone,
        company_phones=(c.phone,),
        days_text="20 iş günü",
        stamps=(firm_stamp(c, look),),
        authority_signature=look,
        student_signature=look,
    )


def _with(spec: DocSpec, *, values: dict[str, str] | None = None, errors: dict[int, str] | None = None, **changes) -> DocSpec:
    merged = dict(spec.values)
    merged.update(values or {})
    return replace(spec, values=merged, errors={**spec.errors, **(errors or {})}, **changes)


def _long_date(day: date) -> str:
    months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
    return f"{day.day} {months[day.month - 1]} {day.year}"


def _short_year(day: date) -> str:
    return day.strftime("%d.%m.%y")


def _documents() -> list[DocSpec]:
    docs: list[DocSpec] = []

    # --- Temiz belgeler: hiçbir madde yanlış değil -------------------------------------------
    docs.append(_with(clean_doc("01", 1, 1, date(2026, 8, 3), "2026-06-20"), note="Temiz; Revizyon 01."))
    docs.append(_with(
        clean_doc("02", 2, 2, date(2026, 8, 3), "2026-07-01", template="rev00", saturday="E", paid="Evet",
                  abroad="Hayır", date_format=_long_date),
        note="Temiz; cumartesi çalışılıyor (20 iş günü cumartesilerle), tarihler yazıyla, çalışan sayısı yazıyla.",
    ))
    d03 = clean_doc("03", 3, 3, date(2026, 8, 10), "2026-06-25")
    c3 = COMPANIES[2]
    docs.append(_with(
        d03,
        values={"company_phone": "", "company_fax": "", "company_email": ""},
        company_phones=(),
        stamps=(firm_stamp(c3, "wet", place="company"), firm_stamp(c3, "wet")),
        note="Temiz; firma telefonu, faksı ve e-postası boş, firma bölümüne basılan kaşede hepsi var (kaşe istisnası).",
    ))
    d04 = clean_doc("04", 4, 4, date(2026, 7, 20), "2026-06-15", template="rev00")
    docs.append(_with(
        d04,
        values={"authority_name": "Doç. Dr. Selma TUNÇ", "authority_title": "Ar-Ge Direktörü",
                "authority_email": "selma.tunc@hayalelektronik.example.com", "authority_phone": "Dahili 116"},
        stamps=(StampSpec("name", ("Doç. Dr. Selma TUNÇ", "Ar-Ge Direktörü"), "wet"),),
        note="Temiz; yetkili unvanlı, isim kaşesi, firma numarası yazılıyken dahili numara.",
    ))
    docs.append(_with(
        clean_doc("05", 5, 5, date(2025, 6, 23), "2025-05-28", template="rev00", date_format=_short_year),
        note="Temiz; 2025 yazı (15 Temmuz tatil), yabancı uyruklu öğrenci (99 ile başlayan numara ve uyruk), iki haneli yıl.",
    ))

    # --- Dijital olarak yapıştırılmış kaşe ve imzalar ------------------------------------------
    pasted = {19: "kaşe resim olarak yapıştırılmış", 20: "yetkili imzası resim olarak yapıştırılmış",
              22: "öğrenci imzası resim olarak yapıştırılmış"}
    docs.append(_with(clean_doc("06", 6, 1, date(2026, 7, 27), "2026-06-29", style="dijital"), errors=pasted,
                      note="Bilgisayarda doldurulmuş; kaşe ve iki imza düz zeminli resim olarak eklenmiş."))
    d07 = clean_doc("07", 7, 2, date(2026, 8, 3), "2026-07-05", style="dijital")
    docs.append(_with(
        d07,
        values={"tc": foreign_tc_number()},
        stamps=(firm_stamp(COMPANIES[1], "pasted", image_key="ortak-kase"),),
        errors={**pasted, 3: "99 ile başlayan yabancı kimlik numarası, uyruk yazılmamış (Örnek 01)"},
        note="Dijital; kaşe görüntüsü belge 08 ile birebir aynı (Örnek 04 ve 15).",
    ))
    d08 = clean_doc("08", 8, 2, date(2026, 8, 10), "2026-07-08", template="rev00", style="dijital")
    docs.append(_with(
        d08,
        values={"engineer_count": "18"},
        stamps=(firm_stamp(COMPANIES[1], "pasted", image_key="ortak-kase"),),
        errors={**pasted, 10: "mühendis sayısı 18, alan belirtilmemiş (Örnek 01)"},
        note="Dijital; kaşe görüntüsü belge 07 ile birebir aynı.",
    ))

    # --- Eksik ya da yapıştırılmış imza --------------------------------------------------------------
    d09 = clean_doc("09", 9, 3, date(2026, 8, 17), "2026-07-10")
    s9 = STUDENTS[8]
    docs.append(_with(
        d09,
        values={"student_contact": f"{s9.email_user}@example.com"},
        student_phone=None,
        student_signature=None,
        errors={22: "öğrenci imzası yok", 4: "öğrenci telefonu yazılmamış (Örnek 03, 16)"},
        note="Eksik imza: öğrencinin onayında imza yok.",
    ))
    d10 = clean_doc("10", 10, 4, date(2026, 7, 20), "2026-06-22", template="rev00")
    docs.append(_with(
        d10,
        values={"company_phone": "612 1400"},
        company_phones=("612 1400",),
        authority_signature=None,
        errors={20: "yetkili imzası yok, yalnızca kaşe var", 7: "firma telefonu 612 1400, kısa numara (Örnek 06)"},
        note="Eksik imza: İmza/Kaşe kutusunda yalnızca kaşe var.",
    ))
    d11 = clean_doc("11", 11, 5, date(2026, 7, 27), "2026-06-30")
    docs.append(_with(
        d11,
        values={"abroad": ""},
        student_signature="pasted_green",
        errors={22: "yeşil zeminli imza fotoğrafı yapıştırılmış (Örnek 14)", 11: "yurt dışı stajı alanı boş (Örnek 13, 14)"},
        note="Taranmış belgenin üzerine öğrenci imzası fotoğraf olarak eklenmiş.",
    ))

    # --- Tarih hataları (madde 26, 21) ----------------------------------------------------------------
    d12 = clean_doc("12", 12, 1, date(2026, 7, 20), "2026-06-18")
    docs.append(_with(d12, values={"end_date": "21.08.2026"},
                      errors={26: "20.07–21.08.2026 arası 25 iş günü, formda 20 gün (Örnek 19)"}, note="Fazla iş günü."))
    d13 = clean_doc("13", 13, 2, date(2026, 8, 3), "2026-07-02", template="rev00")
    docs.append(_with(d13, values={"end_date": "27.08.2026"},
                      errors={26: "03.08–27.08.2026 arası 19 iş günü"}, note="Eksik iş günü."))
    docs.append(_with(clean_doc("14", 14, 3, date(2026, 8, 18), "2026-07-15"),
                      errors={26: "staj 14.09.2026'da, güz yarıyılının ilk günü bitiyor"},
                      note="20 iş günü, ama güz yarıyılıyla çakışıyor."))
    d15 = clean_doc("15", 15, 4, date(2026, 8, 10), "2026-07-31", approval_offset_days=1)
    docs.append(_with(d15, errors={21: "belge staj başlangıcından 10 gün önce yüklenmiş"}, note="Geç teslim."))

    # --- Form sürümü ve sayfa düzeni (madde 25) ----------------------------------------------------------
    docs.append(_with(
        clean_doc("16", 16, 5, date(2026, 8, 3), "2026-07-03", template="rev00"),
        header={"revision_date": "14/07/2026"},
        handwritten_header=("revision_date",),
        errors={25: "Revizyon No 00, ama Revizyon Tarihi elle 14/07/2026 yazılmış (Örnek 02)"},
        note="İki sürümün değerleri karışık.",
    ))
    docs.append(_with(
        clean_doc("17", 17, 1, date(2026, 7, 27), "2026-06-26", template="rev00"),
        header={"document_no": "MF-STJ-FR-01", "first_published": "05.10.2021"},
        errors={25: "eski form sürümü: Doküman No MF-STJ-FR-01, İlk Yayın Tarihi 05.10.2021"},
        note="Eski form sürümü.",
    ))
    docs.append(_with(
        clean_doc("18", 18, 2, date(2026, 8, 10), "2026-07-06"),
        two_pages=True,
        errors={25: "form iki sayfaya taşmış, Sayfa No 1/2"},
        note="Bozuk sayfa düzeni.",
    ))

    # --- Belge türü (madde 0) ----------------------------------------------------------------------------
    d19 = clean_doc("19", 19, 3, date(2026, 8, 3), "2026-07-07", template="rev00")
    docs.append(_with(
        d19,
        values={"company_email": ""},
        stamps=(firm_stamp(COMPANIES[2], "wet", email=False),),
        title="ZORUNLU STAJ KABUL  FORMU (Dönem İçi)",
        errors={0: "sağ üstte EK-1, başlıkta Dönem İçi: iki ibare çelişiyor",
                8: "firma e-postası boş, kaşede de e-posta yok (Örnek 11)"},
        note="Belge türü çelişkili.",
    ))
    docs.append(_with(
        clean_doc("20", 20, 4, date(2026, 10, 5), "2026-09-10", template="ek1a"),
        values={"internship_type_days": "Dönem içi / 20 iş günü"},
        errors={0: "EK-1A dönem içi staj formu; yaz stajı formu değil"},
        note="EK-1A: çalışmaya alınmaz, yalnızca madde 0 etiketli.",
    ))

    # --- Alan hataları ------------------------------------------------------------------------------------
    d21 = clean_doc("21", 21, 5, date(2026, 7, 20), "2026-06-19", template="rev00")
    docs.append(_with(
        d21,
        values={"student_number": "201213709921", "employee_count": "—", "paid": "Hayir"},
        errors={1: "öğrenci numarasında giriş yılı 2012", 9: "çalışan sayısı yalnızca —", 14: "ücret alanında Hayir (ı yerine i)"},
    ))
    d22 = clean_doc("22", 22, 1, date(2026, 7, 27), "2026-06-24")
    docs.append(_with(
        d22,
        values={"authority_email": "ahmet.karaca@kurguyazilim", "authority_phone": ""},
        stamps=(firm_stamp(COMPANIES[0], "wet", phone=False, email=False),),
        errors={17: "yetkili e-postasının alan adında nokta yok", 18: "yetkili telefonu boş, kaşede numara yok (Örnek 16)"},
    ))
    d23 = clean_doc("23", 23, 2, date(2026, 8, 3), "2026-07-04", template="rev00")
    docs.append(_with(
        d23,
        values={"student_name": "Ayşe-Nur Kaplan", "company_activity": "", "saturday_work": "", "authority_title": ""},
        errors={2: "adda tire işareti", 6: "faaliyet alanı boş", 13: "cumartesi alanı boş", 16: "yetkili görev unvanı boş"},
    ))
    d24 = clean_doc("24", 24, 3, date(2026, 7, 27), "2026-06-05")
    docs.append(_with(
        d24,
        values={"company_name": "", "authority_name": "Dr.", "start_date": "31.06.2026"},
        errors={5: "firma adı boş", 15: "yetkili adı yalnızca unvan (Dr.)", 12: "başlama tarihi 31.06.2026 takvimde yok",
                21: "başlama tarihi okunamadığı için teslim süresi denetlenemez",
                26: "başlama tarihi okunamadığı için iş günü denetlenemez"},
    ))
    return docs


DOCUMENTS: list[DocSpec] = _documents()


def labels_rows() -> list[tuple[str, int, str]]:
    return [(f"ek1_{d.id}.pdf", item, result) for d in DOCUMENTS for item, result in d.labels().items()]


def ground_truth() -> dict[str, dict]:
    """Her etiketli belgede modelin kusursuz okuması gereken alanlar (Ek1Fields biçiminde)."""
    truth = {}
    for d in DOCUMENTS:
        if d.template == "ek1a":
            continue
        data = asdict(d.fields())
        data["company_phones"] = list(data["company_phones"])
        # Model maddelerinde (9, 10) kararın dayandığı hücreler; Ek1Fields'te yoktur.
        data["employee_count"] = d.values["employee_count"]
        data["engineer_count"] = d.values["engineer_count"]
        truth[f"ek1_{d.id}.pdf"] = data
    return truth


def manifest_rows() -> list[dict[str, str]]:
    rows = []
    for d in DOCUMENTS:
        errors = "; ".join(f"M{item}: {text}" for item, text in sorted(d.errors.items()))
        rows.append({
            "belge": f"ek1_{d.id}.pdf",
            "sablon": d.template,
            "stil": d.style,
            "yukleme_zamani": d.upload_at.isoformat(),
            "kaynak": "sentetik",
            "aciklama": d.note,
            "bilincli_hatalar": errors or "—",
        })
    return rows
