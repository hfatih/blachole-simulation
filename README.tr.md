<div align="center">

# ✦ Kerr Kara Deliği Simülasyonu

**WebGL 2 ile Tarayıcıda Gerçek Zamanlı Genel Görelilik Işın İzleme**

[![Canlı Demo](https://img.shields.io/badge/Canl%C4%B1%20Demo-GitHub%20Pages-e7a0b9?style=for-the-badge&logo=github&logoColor=white)](https://hfatih.github.io/blachole-simulation/)
[![Canlı Site](https://img.shields.io/badge/Canl%C4%B1%20Site-blackhole.hfatih.com-f0abc5?style=for-the-badge&logo=googlechrome&logoColor=white)](https://blackhole.hfatih.com)
[![Tasarım](https://img.shields.io/badge/Tasar%C4%B1m-Starlit%20G%C3%B6ksel%20G%C3%BCl-ffb6c1?style=for-the-badge&logo=sparkles&logoColor=white)](#starlit--göksel-gül-tasarım-sistemi)

<br/>

[![WebGL 2](https://img.shields.io/badge/WebGL-2.0-blue.svg?style=flat-square)](https://www.khronos.org/registry/webgl/specs/latest/2.0/)
[![Vanilla JavaScript](https://img.shields.io/badge/JavaScript-Vanilla%20ES2022-yellow.svg?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![GLSL](https://img.shields.io/badge/Shaders-GLSL%203.00%20ES-orange.svg?style=flat-square)](https://www.khronos.org/registry/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf)
[![GPL-3.0-only](https://img.shields.io/badge/Lisans-GPL--3.0-green.svg?style=flat-square)](LICENSE)
[![Bağımlılık Yok](https://img.shields.io/badge/Bağımlılık-0-brightgreen.svg?style=flat-square)](#)

![Views](https://hits.sh/github.com/hfatih/blachole-simulation.svg?style=flat-square&label=g%C3%B6r%C3%BCnt%C3%BClenme&color=e7a0b9) [![Stars](https://img.shields.io/github/stars/hfatih/blachole-simulation?style=flat-square&label=y%C4%B1ld%C4%B1z&color=f0abc5)](https://github.com/hfatih/blachole-simulation/stargazers) [![Forks](https://img.shields.io/github/forks/hfatih/blachole-simulation?style=flat-square&label=fork&color=dba8c2)](https://github.com/hfatih/blachole-simulation/forks) [![Last commit](https://img.shields.io/github/last-commit/hfatih/blachole-simulation?style=flat-square&label=son%20commit&color=bca4dd)](https://github.com/hfatih/blachole-simulation/commits)

[✦ Canlı Simülasyon (blackhole.hfatih.com)](https://blackhole.hfatih.com) · [GitHub Pages](https://hfatih.github.io/blachole-simulation/) · [English](README.md) · [Türkçe](README.tr.md)

<br/>

<p align="center">
  <img src="assets/preview.png" alt="Kerr Kara Deliği Simülasyonu Starlit Arayüz Önizlemesi" width="880" style="border-radius: 14px; box-shadow: 0 10px 40px rgba(240,171,197,0.20);" />
</p>

<p align="center">
  <img src="assets/loader.png" alt="3D Dönen Kara Delik Yükleme Ekranı" width="520" style="border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.85); margin-top: 6px;" /><br/>
  <em>Çift katmanlı göreli disk ve mikro yıldız tozu içeren anlık 3D dönen optik kara delik yükleme ekranı.</em>
</p>

<p align="center">
  <em>Dönen bir Kerr kara deliğinin eğri uzay-zamanında etkileşimli jeodezik ışık ışını izleme.<br/>Özel <strong>Starlit / Göksel Gül</strong> tasarım sistemi: derin obsidiyen erik, göksel pembe parıltı, cam morfoloji ve anında açılan 3D yükleme ekranı.</em>
</p>

</div>

---

## İçindekiler

- [Genel Bakış](#genel-bakış)
- [Öne Çıkan Özellikler](#öne-çıkan-özellikler)
- [Starlit / Göksel Gül Tasarım Sistemi](#starlit--göksel-gül-tasarım-sistemi)
  - [Arayüz ve Renk Paleti Felsefesi](#arayüz-ve-renk-paleti-felsefesi)
  - [3D Dönen Kara Delik Yükleme Ekranı](#3d-dönen-kara-delik-yükleme-ekranı)
- [Fizik ve Göreli Optik](#fizik-ve-göreli-optik)
  - [Kerr-Schild Metriği ve Jeodezikler](#kerr-schild-metriği-ve-jeodezikler)
  - [Novikov–Thorne Yığılma Diski](#novikovthorne-yığılma-diski)
  - [Doppler Etkisi ve Kütleçekimsel Kırmızıya Kayma](#doppler-etkisi-ve-kütleçekimsel-kırmızıya-kayma)
  - [Kara Delik Gölgesi, Foton Halkası ve Ergosfer](#kara-delik-gölgesi-foton-halkası-ve-ergosfer)
  - [Zamansı Serbest Düşüş (Kara Deliğe Düşüş)](#zamansı-serbest-düşüş-kara-deliğe-düşüş)
  - [EHT (Event Horizon Telescope) Benzetimi](#eht-event-horizon-telescope-benzetimi)
- [Grafik Motoru ve Çalışma Mantığı](#grafik-motoru-ve-çalışma-mantığı)
  - [Kasmayan Aşamalı Başlatma ve Yükleme Ekranı](#kasmayan-aşamalı-başlatma-ve-yükleme-ekranı)
  - [Zamansal Kenar Yumuşatma ve Üst Örnekleme (TAAU)](#zamansal-kenar-yumuşatma-ve-üst-örnekleme-taau)
  - [Çift Piramit Parlama (Bloom) ve Ton Eşleme](#çift-piramit-parlama-bloom-ve-ton-eşleme)
  - [Kodla Üretilen Kozmik Çevre](#kodla-üretilen-kozmik-çevre)
- [Hızlı Başlangıç](#hızlı-başlangıç)
- [Kontroller ve Kısayollar](#kontroller-ve-kısayollar)
- [Hazır Sahneler (Presets)](#hazır-sahneler-presets)
- [URL Parametreleri](#url-parametreleri)
- [Fizik Doğrulaması ve Testler](#fizik-doğrulaması-ve-testler)
- [Proje Dosya Yapısı](#proje-dosya-yapısı)
- [Bilimsel Kaynaklar](#bilimsel-kaynaklar)

---

## Genel Bakış

Bu proje, dönen (Kerr) bir kara deliğin eğri uzay-zamanında Einstein'ın Genel Görelilik Teorisi denklemlerini tarayıcınızda doğrudan çözen gerçek zamanlı bir fizik simülasyonudur. Ekrandaki her piksel, gözlemcinin kamera tetradından uzay-zamanda geriye doğru izlenen bir ışık ışını (sıfır jeodezik) olarak hesaplanır.

Geleneksel üç boyutlu grafiklerde kullanılan doku hileleri veya önceden render edilmiş sahte görseller yerine bu simülatör:
- Kerr-Schild koordinatlarında analitik metrik ve Christoffel türevlerini hesaplar.
- Novikov–Thorne modeliyle gerçekçi sıcaklık ve diferansiyel Kepler hız alanını simüle eder.
- Kara cisim Planck ışımasını göreli Doppler faktörünün dördüncü kuvvetiyle ($g^4$) renklendirir.
- Olay ufkunu tekillik olmadan geçerek iç Cauchy ufkuna kadar serbest düşüş yapabilir.
- Sıfır dış görsel dosyası veya 3B model: Samanyolu, nebulalar, toz şeritleri, disk türbülansı ve yıldızlar tamamen GLSL koduyla anlık üretilir.

---

## Öne Çıkan Özellikler

- **Kuramsal Doğruluk**: Hamilton denklemleri, ufukta tekil olmayan Kerr-Schild koordinatlarında analitik türevlerle ve uyarlanır adımlı 4. derece Runge-Kutta (RK4) sayısal integrasyonuyla çözülür.
- **Astrofizik & Gelgit Telemetrisi (v2.0)**: 7 farklı kütle ölçeğinde (`Sgr A*`, `M87*`, `TON 618`, `GW150914`, `Cygnus X-1`, `Gargantua`, `10 M☉`) ergosfer sınırı $r_E(\theta)$, çerçeve sürükleme frekansı $\Omega_H$, Novikov–Thorne ışıma verimi $\eta(a_*)$, D-biçimli gölge asimetrisi & EHT mikroark-saniye çapı, Hawking sıcaklığı $T_H$ ve insan boyu (1,8 m) boyunca canlı spagettileşme/gelgit ivmesi ($g$).
- **LIGO / Virgo / KAGRA Chirp Lab (v2.0)**: Gerçek GWOSC olayları (`GW150914`, `GW170817`, `GW190521`, `GW190814`, `GW230529`) için chirp kütlesi $\mathcal{M}_c$, ISCO frekansı, Berti, Cardoso & Will (2006) $l=m=2$ QNM sönümleme modları, canlı dalga biçimi tuvali, WebAudio chirp sesi ve tek tıkla kalıntıyı 3B sahneye yükleme.
- **Çift Dil (TR / EN) ve Paylaşım**: Anlık Türkçe/İngilizce geçişi (`?lang=en`), URL parametreleriyle sahne paylaşımı ve Gökyüzü Veri Portalı / AstroNews ekosistem bağlantıları.
- **Yığılma Diski Fiziği**: Novikov–Thorne (Page–Thorne) ince disk modeli, ISCO (en içteki kararlı dairesel yörünge) iç sınırı, diferansiyel dönme, viskoz türbülans ve ışığın yol alma süresi gecikmesi.
- **Göreli Optik**: Kütleçekimsel merceklenme, Einstein halkaları, çoklu görüntüler, Doppler kayması (yaklaşan taraf maviye kayıp parlar, uzaklaşan taraf kızıllaşıp söner) ve kütleçekimsel kırmızıya kayma.
- **Kara Deliğe Serbest Düşüş**: Gerçek bir zamansı jeodezik üzerinde durgun halden bırakılarak olay ufkundan içeri giriş; anlık özzaman ($\tau$) ve metrik katsayılarını gösteren HUD telemetrisi.
- **Işık Yolları Diyagramı**: Ekvator düzleminde kameradan çıkan ışık ışınlarının foton küresi etrafında nasıl büküldüğünü gösteren canlı 2D diyagram tuvali.
- **EHT Teleskop Görünümü**: Event Horizon Telescope'un 1,3 mm VLBI çözünürlüğünü taklit eden çok ölçekli Gauss filtreleme modu (M87* ve Sgr A* gözlemleri benzeri).
- **Starlit / Göksel Gül Estetiği**: Derin obsidiyen erik tonu (`#150a14`), göksel pembe kontroller (`#f0abc5`), saydam cam paneller (`blur(20px)`) ve anında açılan 3D dönen kara delik yükleme ekranı.
- **Uyarlanır Performans**: Dinamik çözünürlük ölçekleme ve TAAU sayesinde farklı GPU güçlerinde 60 FPS hedefi korunur.

---

## Starlit / Göksel Gül Tasarım Sistemi

Simülasyonun kullanıcı arayüzü, derin uzay telemetrisi ile estetik zarafeti birleştiren imza **Starlit / Göksel Gül** tasarım sistemiyle hazırlanmıştır:

<div align="center">
  <img src="assets/preview.png" alt="Starlit Tasarım Sistemi Genel Görünüm" width="880" style="border-radius: 14px; box-shadow: 0 12px 36px rgba(240,171,197,0.18);" />
</div>

<br/>

### Arayüz ve Renk Paleti Felsefesi

| Tasarım Katmanı | Renk Kodu | Görsel İşlev ve Uygulama |
| :--- | :---: | :--- |
| **Kozmik Derin Uzay** | `#150a14` · `#07040a` | Derin obsidiyen erik ve kadife uzay boşluğu zemin |
| **Cam Kartlar (Glassmorphism)** | `rgba(25, 12, 24, 0.68)` | Çok geçişli arkaplan bulanıklığı (`backdrop-filter: blur(20px)`), `18px` kavisli köşeler ve iç ışıma |
| **Kenarlık Çizgileri** | `rgba(240, 171, 197, 0.20)` | Telemetri kontrollerini kozmik ışınlardan ayıran zarif pembe kılcal sınırlar |
| **Göksel Gül (Celestial Rose)** | `#f0abc5` | Birincil telemetri ışıltısı, aktif mod halkaları ve ISCO yörünge çizgileri |
| **Yıldız Işığı Pembesi** | `#ffd3e0` | İkincil vurgular, kaydırıcı (slider) gradyan dolguları ve tipografi parıltısı |
| **Doppler Camgöbeği** | `#8fb7ff` | Göreli kinematik maviye kayma ve kaçan ışık vektörleri |
| **Mod Seçici (Kapsül)** | Yüzen Hap Butonlar | Cam taban üzerinde parıldayan pembe aktif durum (`.on`) ve kırmızımsı dalış (`.plunge`) |
| **2D Ekvator Diyagramı** | Canlı Tuval | `#f0abc5` ISCO çizgisi, dönme yön oku ve kamera konumuyla gerçek zamanlı ışık yolları |

### 3D Dönen Kara Delik Yükleme Ekranı

<div align="center">
  <img src="assets/loader.png" alt="3D Kara Delik Yükleme Ekranı Detayı" width="560" style="border-radius: 12px; box-shadow: 0 8px 32px rgba(0,0,0,0.9);" />
</div>

<br/>

Kişisel portfolyo tasarımından ödünç alınıp fizik motoruna uyarlanmıştır:
- **3D Optik Örtme (Occlusion)**: Yığılma diski iki bağımsız derinlik katmanından oluşur (arkada `.loader__disk` ve gölgenin içine yerleştirilmiş `clip-path: inset(50% 0 0 0)` ile ön tarafta dönen `.loader__disk--front`). Bu sayede diskin ön yarısı olay ufkunun önünden geçerken arka yarısı deliğin arkasında kalır ve gerçek 3D optik mercek hissi verir.
- **Çift Zıt Konik Türbülans**: $2,8\text{ sn}$ ve $7,0\text{ sn}$ periyotlarla zıt yönlerde dönen iki konik gradyan katmanı ve $6^\circ$ eksen eğikliği ile diskin türbülanslı diferansiyel kayması modellenir.
- **Sıfır Gecikmeli İlk Boyama (First Paint)**: HTML'de doğrudan `<body>` etiketinin en tepesinde yer alır. Tüm yapay gecikmeler ve CSS bulanıklık beklemeleri kaldırılarak sayfanın ilk açılış milisaniyesinde (frame 0) karadeliğin, parıltının ve yıldızların eksiksiz görünmesi sağlanmıştır; boş ekran beklemesi yoktur.
- **Tabular Mono Telemetri**: Monospace ilerleme sayacı (`000%` – `100%`), ışıltılı gradyan ilerleme çubuğu ve simülasyon başladığında yumuşak çözülerek kaybolma geçişi (`.is-leaving`).

---

## Fizik ve Göreli Optik

### Kerr-Schild Metriği ve Jeodezikler

Kütlesi $M$, dönme parametresi $a = J/M$ olan yüksüz, dönen bir kara deliğin uzay-zaman geometrisi Kartezyen Kerr-Schild koordinatlarında $(t, x, y, z)$ şu formdadır:

$$g_{\mu\nu} = \eta_{\mu\nu} + 2 H l_\mu l_\nu$$

Burada $\eta_{\mu\nu} = \text{diag}(-1, 1, 1, 1)$ Minkowski metriği, $l_\mu$ bir sıfır vektör alanı ($g^{\mu\nu} l_\mu l_\nu = 0$) ve $H$ skalar fonksiyonudur:

$$H = \frac{M r^3}{r^4 + a^2 z^2}$$

Radyal koordinat $r$, elipsoidal bağıntı ile örtük olarak belirlenir:

$$\frac{x^2 + y^2}{r^2 + a^2} + \frac{z^2}{r^2} = 1$$

Kerr-Schild koordinatları dış olay ufkunda ($r_+$) ve iç ufukta ($r_-$) tekil değildir (analitiktir):

$$r_+ = M + \sqrt{M^2 - a^2}, \quad r_- = M - \sqrt{M^2 - a^2}$$

Işık yolları, Hamiltonian $H(x, p) = \frac{1}{2} g^{\mu\nu} p_\mu p_\nu = 0$ ile Hamilton denklemlerini izler:

$$\frac{dx^\mu}{d\lambda} = g^{\mu\nu} p_\nu, \quad \frac{dp_\mu}{d\lambda} = -\frac{1}{2} \partial_\mu g^{\alpha\beta} p_\alpha p_\beta$$

Tüm $\partial_\mu g^{\alpha\beta}$ metrik türevleri `js/physics.js` ve `js/shaders.js` içinde analitik türevlerle kapalı formda hesaplandığı için sonlu fark yaklaşımlarının sayısal kararsızlıkları yaşanmaz.

### Novikov–Thorne Yığılma Diski

Yığılma diski Novikov & Thorne (1973) ve Page & Thorne (1974) genel göreli ince disk çözümünü takip eder. Gaz, en içteki kararlı yörünge ($r_{\text{ISCO}}$) ile dış yarıçap $r_{\text{out}}$ arasında Kerr Kepler açısal hızıyla döner:

$$\Omega_K = \frac{\sqrt{M}}{r^{3/2} + a \sqrt{M}}$$

Diskin radyal sıcaklık profili $T(r)$, $r_{\text{ISCO}}$ noktasında sıfıra iner ve $r \approx 1,5 - 1,8 \, r_{\text{ISCO}}$ bölgesinde en yüksek değerine ulaşır:

$$T(r) = T_{\text{max}} \cdot f_{\text{NT}}(r, a)^{1/4}$$

### Doppler Etkisi ve Kütleçekimsel Kırmızıya Kayma

Diskteki gaz elemanının 4-hızı $u^\mu_{\text{em}}$ ve gözlemcinin 4-hızı $u^\mu_{\text{obs}}$ olduğunda algılanan enerji oranı (Doppler faktörü $g$):

$$g = \frac{p_\mu u^\mu_{\text{obs}}}{p_\nu u^\nu_{\text{em}}}$$

- **Kinematik Doppler Kayması**: Gözlemciye doğru yaklaşan disk kolu göreli hızlarda ($v \approx 0,3 - 0,5c$) döndüğü için güçlü şekilde maviye kayar ve parlar. Uzaklaşan kol ise kızıllaşır ve söner.
- **Kütleçekimsel Kırmızıya Kayma**: Kara deliğin derin potansiyel kuyusundan tırmanan fotonlar kütleçekimsel zaman genleşmesi nedeniyle enerji kaybeder.
- **Bolometrik Işıma Gücü**: Gözlenen toplam ışınım akısı Doppler faktörünün 4. kuvvetiyle orantılıdır ($I_{\text{obs}} = g^4 I_{\text{em}}$).

Her disk noktası yerel olarak bir kara cisimdir. Gözlenen renk $g \cdot T_{\text{yerel}}$ sıcaklığındaki Planck spektrumundan elde edilir.

### Kara Delik Gölgesi, Foton Halkası ve Ergosfer

- **Ergosfer ve Sürüklenme**: Statik sınır yarıçapı $r_E(\theta) = M + \sqrt{M^2 - a^2 \cos^2\theta}$ şeklindedir. Ergosfer içinde uzay-zaman Lense-Thirring çerçeve sürüklenmesiyle öyle kuvvetli döndürülür ki hiçbir nesne durgun kalamaz.
- **Gölge Asimetrisi**: Schwarzschild kara deliğinde ($a=0$) gölge yarıçapı analitik olarak $3\sqrt{3}M \approx 5,196 M$ iken, dönen Kerr deliğinde ($a \to M$) dönme yönünde ilerleyen ışınlar deliğe çok daha fazla yaklaşabildiğinden gölge belirgin bir **D biçimi** alır.
- **Foton Halkası**: Kritik etki parametresinin hemen dışından teğet geçen ışınlar delik etrafında bir ya da birkaç tam tur atıp kurtulur; bu durum sonsuz iç içe foton alt halkaları oluşturur ve diskin arka tarafının deliğin hem üstünden hem altından kıvrılarak görünmesini sağlar.

### Zamansı Serbest Düşüş (Kara Deliğe Düşüş)

Klavye veya menüden düşüş moduna geçildiğinde (`D` tuşu), kamera durgun bir gözlemciden bırakılarak serbest düşüş zamansı jeodeziğine ($u^\mu u_\mu = -1$) girer:
- Kamera ufkuna yaklaştıkça dış evren ışık sapmasıyla tepede daralan parlak bir halka halinde küçülür.
- Kerr-Schild koordinatları olay ufkunda tekil olmadığı için simülasyon $r_+$ sınırını pürüzsüzce geçer.
- Ufkun içinde $r$ zaman gibi davranır ve gözlemci kaçınılmaz olarak iç Cauchy ufkuna ($a > 0$) veya merkez tekilliğe ($a = 0$) doğru ilerler.

### EHT (Event Horizon Telescope) Benzetimi

Arayüzden EHT modu açıldığında, Event Horizon Telescope'un 1,3 mm (230 GHz) dalga boyundaki 20 mikro-yay-saniyelik VLBI çözünürlüğü Gauss filtreleme piramidiyle taklit edilir.

---

## Grafik Motoru ve Çalışma Mantığı

```
                  ┌────────────────────────────────────────┐
                  │         Kamera ve Işın Geometrisi      │
                  └───────────────────┬────────────────────┘
                                      │
                                      ▼
                  ┌────────────────────────────────────────┐
                  │       trace.frag (Kerr RK4 İzleyici)   │
                  │   - Hamilton denklemleri ve KS metriği │
                  │   - Novikov-Thorne diski ve Doppler g⁴ │
                  │   - Kodla üretilen yıldızlar ve gök    │
                  └───────────────────┬────────────────────┘
                                      │
                                      ▼
                  ┌────────────────────────────────────────┐
                  │      neigh.frag (Komşuluk İstatistiği) │
                  └───────────────────┬────────────────────┘
                                      │
                                      ▼
                  ┌────────────────────────────────────────┐
                  │       taa.frag (TAAU Üst Örnekleme)    │
                  │   - Piksel altı Halton kayması         │
                  │   - Varyans kırpma ve geçmiş harmanlama│
                  └───────────────────┬────────────────────┘
                                      │
                                      ▼
                  ┌────────────────────────────────────────┐
                  │      down.frag / up.frag (Parlama)     │
                  │   - 13-örnekli çift piramit filtresi   │
                  └───────────────────┬────────────────────┘
                                      │
                                      ▼
                  ┌────────────────────────────────────────┐
                  │    composite.frag (Ton Eşleme & Çıkış) │
                  │   - ACES eğrisi, vinyet, film greni    │
                  │   - İsteğe bağlı EHT çözünürlük bluru  │
                  └───────────────────┬────────────────────┘
                                      │
                                      ▼
                                Ekrana Çizim
```

### Kasmayan Aşamalı Başlatma ve Yükleme Ekranı

Ağır ışın izleme gölgelendiricileri ve prosedürel doku üretimleri başlangıçta ana JavaScript iş parçacığını dondurabilir. Bu sorunu ortadan kaldırmak için modern bir asenkron başlatma hattı uygulanmıştır:
1. **Aşamalı Gölgelendirici Derleme**: 10 gölgelendirici programı (`skygen`, `trace`, `taa`, `neigh`, `down`, `up`, `comp`, `skyview`, `maxlum`, `autoexp`) tarayıcı animasyon döngüsünü serbest bırakarak adım adım derlenir.
2. **Kare Bazlı Gökyüzü Üretimi**: 6 yüzlü 1024x1024 HDR küp haritası tek bir döngüde değil, kareler arasında paylaştırılarak canlı yüzde çubuğuyla üretilir.
3. **GPU Boru Hattı Ön-Isıtması (Warmup)**: Yükleme ekranı kalkmadan önce arka planda 2 ısınma karesi çizilerek GPU sürücüsünün pipeline state nesneleri ve dokuları önbelleğe alması sağlanır.
4. **Kusursuz Geçiş**: Lüks siyah delik yükleme ekranı yumuşak bir animasyonla erir; simülasyon takılma veya siyah ekran olmadan doğrudan 60 FPS akıcılıkla karşınıza çıkar.

### Zamansal Kenar Yumuşatma ve Üst Örnekleme (TAAU)

- **Halton Örneklemesi**: Kamera koordinatları her karede 16 adımlı düşük tutarsızlıklı Halton dizisiyle piksel altı düzeyde kaydırılır.
- **Komşuluk Varyans Kırpması**: Hareket anında hayalet görüntüleri (ghosting) önlemek için geçmiş pikseller anlık varyans kutusuna ($\mu \pm 1,25\sigma$) sıkıştırılır.
- **Dinamik Çözünürlük**: Işın izleme daha düşük iç çözünürlükte (ör. 0,6x - 0,85x) çalışırken TAAU ile ekran çözünürlüğünde keskinleştirilir.

### Çift Piramit Parlama (Bloom) ve Ton Eşleme

- 8 seviyeli aşağı ve yukarı örnekleme piramidi (13 noktalı filtre), yığılma diskinin göz alıcı ışığını fiziksel olarak sahnede dağıtır.
- Yüksek dinamik aralıklı ($10^0$ ila $10^5$) Planck foton akısı Reinhard / ACES ton eşleme eğrisiyle ekrana aktarılır.

### Kodla Üretilen Kozmik Çevre

Projeye hiçbir dış resim dosyası eklenmemiştir:
- 9 oktavlı 3B Kesirli Brown Hareketi (FBM) ile gaz bulutsuları.
- 8 oktavlı çıkıntılı çok-fraktal gürültü ile karanlık yıldızlararası toz şeritleri.
- Analitik Samanyolu sarmal kolları ve 20.000'den fazla gerçek tayf renkli yıldız haritası.

---

## Hızlı Başlangıç

### Donanım ve WebGL 2 Gereksinimleri
- **WebGL 2.0 Çekirdeği**: Çizim bağlamı (`webgl2`).
- **`EXT_color_buffer_float`**: HDR ve TAAU için kayan noktalı render hedefleri.
- **`OES_texture_float_linear`**: Parlama (bloom) için kayan noktalı dokularda doğrusal filtreleme.
- **`EXT_disjoint_timer_query_webgl2`** *(isteğe bağlı)*: Arayüzdeki gerçek zamanlı nanosaniye GPU profillemesi.
- Hiçbir harici paket ya da derleme aracı gerekmez.

### Yöntem 1: Doğrudan Açma
`index.html` dosyasını tarayıcınıza sürükleyip bırakarak veya çift tıklayarak doğrudan açabilirsiniz.

### Yöntem 2: Yerel Sunucu (Önerilen)
Python ile:
```bash
python -m http.server 8000
```

Node.js ile:
```bash
npx serve .
```

Tarayıcınızda [http://localhost:8000](http://localhost:8000) adresine gidin.

---

## Kontroller ve Kısayollar

| İşlem | Fare / Dokunmatik | Klavye Kısayolu |
| :--- | :--- | :--- |
| **Yörüngede Döndür** | Sol tıkla sürükle | Yön tuşları / sürükle |
| **Etrafa Bak (Serbest Bakış)** | `Shift` + sürükle | `Shift` + sürükle |
| **Yaklaş / Uzaklaş (FOV)** | Fare tekerleği / Çimdik | Tekerlek |
| **Sinematik Mod** | — | `C` |
| **Serbest Yörünge Modu** | — | `O` |
| **Kara Deliğe Düşüş** | Başlıktaki buton | `D` |
| **Otomatik Tur** | Başlıktaki buton | `T` |
| **GW Chirp Lab** | Üst bar / Panel butonu | `G` |
| **Zamanı Durdur / Başlat** | Panel anahtarı | `Boşluk` |
| **Hazır Sahneler (1–8)** | Panel butonları | `1` – `8` |
| **Arayüzü Gizle / Göster**| — | `H` |
| **Ayarlar Panelini Aç / Kapa**| Sağ alt buton | `P` |
| **Bilgi Kartı (Rehber)** | "Neyi görüyorsun?" butonu | `I` veya `?` |
| **Tam Ekran** | — | `F` |
| **Ekran Görüntüsü Al (PNG)**| — | `S` |
| **Bakış Açısını Sıfırla** | Tuvale çift tıkla | Çift tıkla |

---

## Hazır Sahneler (Presets)

| Tuş | Sahne | Dönme ($a/M$) | Eğim | Açıklama |
| :---: | :--- | :---: | :---: | :--- |
| `1` | **Fiziksel Görünüm** | `0,900` | $82^\circ$ | Gerçekçi Novikov–Thorne diski, etkin Doppler kayması ve $g^4$ parlaklığı. |
| `2` | **Gargantua** | `0,990` | $87^\circ$ | *Interstellar* tarzı: kritik sınıra yakın dönme, kalın ve altın sarısı disk. |
| `3` | **Kutup Üstünden** | `0,900` | $6^\circ$ | Kutup bakışı: simetrik Einstein halkası ve yığılma diski katmanları. |
| `4` | **Tam Kenardan** | `0,900` | $89,5^\circ$ | Ufkun hem üstüne hem altına katlanan diskin aşırı merceklenme görünümü. |
| `5` | **Yakın Geçiş** | `0,900` | $84^\circ$ | $r = 7,5M$ mesafeden geniş açılı ($75^\circ$) kütleçekimsel bükülme deneyimi. |
| `6` | **Lens Haritası** | `0,000` | $90^\circ$ | Disk kapalı, koordinat ızgarası açık; ışığın bükülmesini haritalandırır. |
| `7` | **M87* (EHT)** | `0,900` | $17^\circ$ | Event Horizon Telescope radyo astronomi çözünürlüğü benzetimi. |
| `8` | **Göreli Jet** | `0,900` | $64^\circ$ | Dönme ekseni boyunca fışkıran göreli senkrotron plazma jeti. |

---

## URL Parametreleri

Simülasyon ayarlarını URL üzerinden belirterek doğrudan belirli bir sahneyle açabilirsiniz:

```text
http://localhost:8000/?preset=gargantua&scale=0.85&ui=1
```

| Parametre | Tür | Varsayılan | Açıklama |
| :--- | :---: | :---: | :--- |
| `preset` | metin | `fiziksel` | Başlangıç hazır sahnesi (`fiziksel`, `gargantua`, `kutup`, `kenar`, `yakin`, `lens`, `m87`, `jet`). |
| `mode` | metin | `cinematic` | Kamera modu (`cinematic`, `orbit`, `plunge`, `tour`). |
| `spin` | sayı | `0.9` | Dönme parametresi $a/M$ ($0,0$ ila $0,998$). |
| `dist` | sayı | `28.0` | Kamera uzaklığı ($M$ cinsinden). |
| `incl` | sayı | `82.0` | Eğim açısı ($1,5^\circ$ ila $178,5^\circ$). |
| `fov` | sayı | `50.0` | Görüş açısı derece. |
| `scale` | sayı | dinamik | Sabit çözünürlük ölçeği ($0,3$ ila $1,0$). |
| `quality` | metin | `yuksek` | Işın adımı kalitesi (`dusuk`: 220, `orta`: 320, `yuksek`: 460, `ultra`: 800). |
| `skysize` | tamsayı | `1024` | Gökyüzü küp haritası çözünürlüğü ($512$, $1024$, $2048$). |
| `eht` | mantıksal | `false` | EHT modunu açık başlatır (`1` veya `true`). |
| `lang` | metin | `tr` | Arayüz dili (`tr` veya `en`). |
| `gw` | mantıksal | `0` | `1` verilirse LIGO/Virgo/KAGRA Chirp Lab açık başlatır. |
| `ui` | mantıksal | `1` | `0` verilirse tüm arayüzü gizler. |
| `panel` | mantıksal | `1` | `0` verilirse ayarlar panelini kapalı başlatır. |
| `diagram`| mantıksal | `1` | `0` verilirse ışık diyagramını gizler. |

---

## Fizik Doğrulaması ve Testler

Simülasyonun CPU çekirdeği (`js/physics.js`), analitik görelilik çözümlerine karşı otomatik olarak sınanır:

```bash
node dev/test_physics.js
```

### Başarıyla Doğrulanan Kriterler
- **Sıfır Kısıtı Sapması**: Işın boyunca $|H| = |g^{\mu\nu} p_\mu p_\nu| < 10^{-4}$ korunumu.
- **Schwarzschild Gölge Yarıçapı**: Analitik $b_{\text{krit}} = 3\sqrt{3}M \approx 5,19615 M$ değeriyle virgülden sonra 4 basamak tam uyum.
- **Kerr Kritik Etki Parametreleri**: $a = 0,0; 0,5; 0,9; 0,99$ için Carter sabiti analitik değerleriyle $0,02M$ içinde örtüşme:
  - $a = 0,5$: İleri $b = 4,096$, Geri $b = 6,138$
  - $a = 0,9$: İleri $b = 2,844$, Geri $b = 6,832$
  - $a = 0,99$: İleri $b = 2,252$, Geri $b = 6,983$
- **ISCO Yarıçapı**: $a=0 \implies 6M$ ve $a=0,9 \implies 2,321M$ tam analitik eşleşme.
- **Serbest Düşüş Özzamanı**: Painlevé–Gullstrand analitik integraliyle %0,01 içinde doğruluk.
- **Astrofizik & GWOSC Telemetrisi (v2.0)**: Ergosfer, çerçeve sürükleme $\Omega_H$, Novikov–Thorne ışıma verimi $\eta(0) = \%5,719 \to \eta(0,998) = \%32,10$, Sgr A* ($\sim 53,3\,\mu\text{as}$) & M87* ($\sim 37,0\,\mu\text{as}$) gölge çapları, gelgit spagettileşme testi, `GW150914` chirp kütlesi & Berti+ (2006) QNM ($f_{\text{RD}} \approx 249,3\text{ Hz}$, $\tau \approx 4,14\text{ ms}$) ve 148 maddelik TR/EN sözlük eşliği testten geçer.

Bağımsız sürüm arşivi (`dist/kerr-black-hole-v2.0.0.zip` + `SHA256SUMS.txt`) oluşturmak için:

```bash
node dev/package.js
```

---

## Proje Dosya Yapısı

```text
blachole-simulation/
├── .github/workflows/
│   ├── pr-tests.yml        # Otomatik Node.js fizik regresyon CI akışı
│   └── release-draft.yml   # Sürüm taslağı oluşturma akışı
├── index.html              # Arayüz iskeleti, Starlit CSS, GW Lab ve tuval
├── favicon.svg             # Starlit Göksel Gül yığılma diski ikonu
├── js/
│   ├── physics.js          # CPU fizik çekirdeği: Kerr metriği, RK4, Novikov-Thorne, telemetri
│   ├── gw.js               # LIGO/Virgo/KAGRA GWOSC kataloğu, QNM & WebAudio chirp sentezi
│   ├── i18n.js             # Çift dil (TR / EN) yerelleştirme sözlüğü
│   ├── shaders.js          # GLSL gölgelendiricileri: Işın izleyici, TAAU, bloom, jet, EHT
│   └── main.js             # WebGL2 motoru: Aşamalı başlatıcı, kamera, HUD, GW & telemetri
├── dev/
│   ├── test_physics.js     # Analitik genel görelilik & GW test paketi (Node.js)
│   ├── package.js          # Statik sürüm paketleyici ve SHA-256 doğrulama üreticisi
│   ├── step_accuracy.js    # Adım boyutu ve yakınsama analizi
│   ├── qgrowth.js          # Momentum vektörü büyüme analizi
│   └── cdp.js              # Headless Chrome DevTools Protocol otomasyon ve test aracı
├── assets/
│   ├── preview.png         # Simülasyon Starlit pembe arayüz önizlemesi
│   └── loader.png          # 3D dönen kara delik yükleme ekranı ekran görüntüsü
├── licenses/
│   └── previous-license.txt
├── LICENSE                 # GNU GPL v3.0
├── README.md               # İngilizce dokümantasyon
└── README.tr.md            # Türkçe dokümantasyon
```

---

## Bilimsel Kaynaklar

1. **Kerr, R. P.** (1963). *Gravitational Field of a Spinning Mass as an Example of Algebraically Special Metrics*. Physical Review Letters, 11(5), 237–238.
2. **Bardeen, J. M.** (1973). *Timelike and null geodesics in the Kerr metric*. Black Holes (Les Houches 1972), 215–239.
3. **Novikov, I. D., & Thorne, K. S.** (1973). *Astrophysics of black holes*. Black Holes (Les Houches 1972), 343–450.
4. **Page, D. N., & Thorne, K. S.** (1974). *Disk-Accretion onto a Black Hole. I. Accretion Spectrum*. The Astrophysical Journal, 191, 499–506.
5. **Luminet, J.-P.** (1979). *Image of a spherical black hole with thin accretion disk*. Astronomy and Astrophysics, 75, 228–235.
6. **Marck, J.-A.** (1996). *Short-cut method of solution of geodesic equations for spinning black holes*. Classical and Quantum Gravity, 13(3), 393.
7. **James, O., von Tunzelmann, E., Franklin, P., & Thorne, K. S.** (2015). *Gravitational lensing by spinning black holes in astrophysics, and in the movie Interstellar*. Classical and Quantum Gravity, 32(6), 065001.
8. **Event Horizon Telescope Collaboration** (2019). *First M87 Event Horizon Telescope Results. I. The Shadow of the Supermassive Black Hole*. The Astrophysical Journal Letters, 875(1), L1.
9. **Berti, E., Cardoso, V., & Will, C. M.** (2006). *Gravitational-wave spectroscopy of massive black holes with the space interferometer LISA*. Physical Review D, 73(6), 064030.
10. **Abbott, B. P., et al. (LIGO Scientific & Virgo Collaborations)** (2016). *Observation of Gravitational Waves from a Binary Black Hole Merger (GW150914)*. Physical Review Letters, 116(6), 061102.

---

<div align="center">
  <sub>Astrofizik ve gerçek zamanlı bilgisayar grafikleri tutkusuyla geliştirilmiştir. GNU GPL v3.0 ile sunulmaktadır.</sub>
</div>

## Lisans

Bu sürümde bize ait kod ve özgün içerik [GNU GPL v3.0](LICENSE) (GPL-3.0-only) altında yayımlanır. Üçüncü taraf kod, yazı tipleri, görseller, veriler ve marka öğeleri kendi lisans ve atıflarına tabidir. [Önceki lisans ve telif bildirimi](licenses/previous-license.txt).

## Kaynak ve İlk Üretici

Bu projenin ilk fikri ve başlangıç sürümü ilk olarak [Avenox](https://github.com/avenoxai) tarafından üretilmiştir. Bu depo, söz konusu ilk çalışma temel alınarak ek özellikler, görsel tasarım güncellemeleri ve devam eden geliştirmelerle sürdürülmektedir.
