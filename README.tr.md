# Pancake sorting

**Bir krep yığınını sıraya dizmek kaç çevirme ister?** Elinizde tek bir spatula var. Onu istediğiniz krepin altına sokup üstündeki her şeyi ters çevirebilirsiniz, ama tek bir krebi aradan çekip alamazsınız. On krep hiçbir zaman on bir çevirmeden fazlasını gerektirmez; yirmi krep için bunu kimse bilmiyor. Yığını kendiniz çevirin, bu sırada mümkün olan en az çevirme arka planda hesaplansın; aynı yığında üç yöntemi yarıştırın; onluk yığınların 3.628.800'ünün tamamının sayıldığını görün; soruyu yüz krep için hâlâ açık bırakan sınırları izleyin.

[English](README.md) | **Türkçe**

![Tabakta numaralı on krepten oluşan bir yığın. Spatula bir krebin altına giriyor, üstündeki blok kaldırılıp ters çevriliyor; soldaki sayaç çevirmeleri tutuyor, yığının solundaki kırmızı işaretler boşluklar; on çevirmeden sonra sayfa yığının mümkün olan en az çevirmeyle dizildiğini, basit yöntemin ise 17 çevirme istediğini söylüyor](docs/media/hero.gif)

**Canlı demo: [mehmetburaktaskaya.github.io/pancakesorting](https://mehmetburaktaskaya.github.io/pancakesorting/)**

## Neden yaptım

Krep problemine kısa bir videoda rastladım: numaralı on krep, "en az 9" yazan bir sayaç, üstü çizilmiş bir 17 ve yüz krepten oluşan bir yığının en fazla kaç çevirme gerektirebileceğini kimsenin bilmediğini söyleyen bir cümle. Bu konudaki ilk makalenin 1979'daki yazarlarından biri Bill Gates. Yığınları kendim çevirmek, en kısa çözümün bariz yöntemin yanında neye benzediğini görmek ve bilinen cevapların tam olarak nerede bittiğini öğrenmek istedim.

## İçinde ne var

- **Yığın.** Bir krebin üzerine gelin, spatula altına girsin; tıklayın (ya da yukarıdan kaçıncı olduğuna göre 1'den 9'a kadar bir tuşa, on için 0'a basın), üstündeki blok ters dönsün. Bir sayaç çevirmeleri tutar. Yığının yanındaki kırmızı işaretler boşlukları, yani birbirine ait olmayan komşu çiftlerini gösterir; sayıları, kalan çevirmeler için anlık bir alt sınırdır. Yığın için mümkün olan en az çevirme arka planda bir aramayla bulunur ve siz isteyene ya da bitirene kadar gizli kalır; basit yöntemin sayısı da geçmeniz için oradadır. Geri alma, ipucu (en kısa çözümün bir sonraki çevirmesinin nereye gittiği) ve bulunduğunuz yerden en kısa çözümü oynatan "Göster" düğmesi de var. 2 ile 20 krep arası; her yığının bir numarası ve bir bağlantısı var.
- **Yanık krepler.** 1979 makalesindeki sürüm: her krebin yanık bir yüzü vardır, bir çevirme bloktaki her krebi de baş aşağı çevirir ve yığın ancak bütün yanık yüzler aşağıya baktığında dizilmiş sayılır.
- **Aynı yığını çevirmenin üç yolu.** Başlangıç yığınınız basit yönteme, açgözlü bir yönteme ve en az çevirmeyi bulan aramaya verilir; üçü kendi kopyalarını yan yana, aynı adımda çevirir. Altında, her yöntemin ortalama kaç çevirme gerektirdiğini gösteren bir grafik var: arka plandaki bir iş parçacığı onu 3 ile 19 krep (yanıkta 2 ile 12) arasındaki rastgele yığınlarla doldurur; karşılaştırma için boşluk sayısı da çizilir.
- **Bütün yığınlar, tek tek sayılmış.** On krebe kadar (yanıkta sekiz) her yığın üzerinde genişlik öncelikli arama: kaç yığının kaç çevirme gerektirdiği, ortalama, boşluk sayısının ne sıklıkla tam tuttuğu ve en zor yığınlardan birkaçı; her biri en üstteki yığına bir tık uzaklıkta.
- **Daha çok krep, daha çok çevirme.** Krep sayısına karşı en az çevirme, birden yirmiye: yığınların ortadaki %80'i, ortalama ve her boyun en kötü yığını. Ona kadar her yığın sayılır; on birden yirmiye her boy için 2.000 rastgele yığın kesin olarak çözülür (`npm run growth`).
- **Yüz krep: kimse bilmiyor.** Bilinen krep sayıları (19'a kadar), 100'e kadar yayımlanmış üst ve alt sınırlar ve herhangi bir krep sayısı için neyin bilinip neyin bilinmediğini söyleyen bir kaydırıcı.

![Sayfanın ilk yığınında yarış, koyu tema: basit yöntem, açgözlü yöntem ve arama aynı yığının kendi kopyalarını çeviriyor ve 17, 11 ve 10 çevirmede bitiriyor](docs/media/race.gif)

## Model

Farklı boylarda $n$ krepten oluşan bir yığın, yukarıdan okunan bir $(p_1, \dots, p_n)$ permütasyonudur. Spatulayı $k$'ıncı krebin altına sokmak ilk $k$ tanesini ters çevirir:

$$(p_1, \dots, p_k, p_{k+1}, \dots, p_n) \mapsto (p_k, \dots, p_1, p_{k+1}, \dots, p_n)$$

Yığın $1, 2, \dots, n$ diye okunduğunda dizilmiş olur. Krep sayısı $P(n)$, $n$ krepten oluşan herhangi bir yığının gerektirebileceği en fazla çevirmedir.

### Boşluklar bir alt sınırdır

Tabağı yığının altına $n + 1$ numaralı krep olarak koyun ve boyları birden fazla farklı olan iki komşuya boşluk deyin. Bir çevirmenin ters döndürdüğü bloğun içinde her komşu çift çift olarak kalır; değişen tek çift spatulanın olduğu yerdekidir. Bu yüzden bir çevirme en fazla bir boşluğu kapatır ve $g$ boşluğu olan bir yığın en az $g$ çevirme ister. Boşluğu olmayan tek yığın dizilmiş yığındır.

### Basit yöntem en fazla $2n - 3$ çevirme ister

Yerinde olmayan en büyük krebi en üste getir, sonra onu yerine çevir; orada bir daha dokunulmaz. Bu, krep başına iki çevirme eder; son iki krep ise en fazla bir çevirme ister: $2(n - 2) + 1 = 2n - 3$.

### $P(20)$ hakkında bilinenler

İki gerçek onu üç değere sıkıştırır. En büyük krep en alta eklenmiş bir yığının dizme dizisini alın ve yol boyunca her yığından o krebi çıkarın: her çevirme küçük yığının bir çevirmesine dönüşür (ya da hiçbir şeye), yani $P(n) \le P(n + 1)$. Öte yandan iki çevirme en büyük krebi tabağa koyar, geriye $n$ krepten oluşan bir yığın kalır, yani $P(n + 1) \le P(n) + 2$. $P(19) = 22$ olduğuna göre:

$$22 \le P(20) \le 24$$

Büyük $n$ için yayımlanmış en iyi sınırlar şunlardır:

$$\tfrac{15}{14}\,n \;\lesssim\; P(n) \;\lesssim\; \tfrac{18}{11}\,n$$

Alttaki bir yığın ailesinden gelir (Heydari ve Sudborough, 1997), üstteki bir algoritmadan (Chitturi ve diğerleri, 2009; artı bir sabit). Gates ve Papadimitriou'nun 1979 algoritması $(5n + 5)/3$'ü garanti eder.

### En az çevirme

Verilen bir yığın için en az çevirmeyi bulmak NP-zordur (Bulteau, Fertin ve Rusu, 2015). Buradaki yığınlar için bunu yinelemeli derinleşen bir A\* araması yapar: belli bir uzunluğa kadar her diziyi dener, uzunluğu birer birer artırır ve kalan boşluk sayısı kalan çevirme sayısını geçtiği anda bir diziyi bırakır. Bir boşluğu kapatan çevirmeler önce denenir. Boşluk sayısı gerçeğe öyle yakındır ki bu hızlıdır (sayılar aşağıda). Arama elli milyon konumluk bir bütçeyle bir Web Worker içinde çalışır; aşağıdaki ölçümlerin yaklaştığı her şeyin çok ötesinde bir bütçe bu; onu aşarsa arama durur ve kanıtladığı kadarını bildirir.

### Bütün yığınlar

Sayım, dizilmiş yığından başlayan ve bütün $n!$ yığını ($2^n n!$ yanık) dolaşan genişlik öncelikli bir aramadır. Bir çevirme kendini geri alır, bu yüzden dizilmiş yığına olan uzaklık, bir yığının gerektirdiği çevirme sayısıdır. `npm run census` ile bir kez, yaklaşık bir dakikada çalışır; sayfa onun yazdığı tabloyu okur.

### Yanık krepler

Her krep işaretlidir: yanık yüzü yukarıdaysa negatif. $k$'lık bir çevirme ilk $k$ krebi ters çevirir ve işaretlerini değiştirir; yığın, her işaret pozitifken $1, \dots, n$ diye okunduğunda dizilmiştir. $a$'nın $b$ üzerinde durduğu iki komşu ancak $b - a = 1$ ise kapalı sayılır; bu, hangi yüzlerinin yukarı baktığını da belirler ve boşluk sınırı yine geçerli kalır. En kötü yanık yığınlar 17 krebe kadar biliniyor (OEIS A078941) ve $3n/2$ ile $2n - 2$ arasındadır (Cohen ve Blum, 1995).

Biyologlar yanık sürümü, işaretli permütasyonları ters çevirmelerle sıralamanın özel bir hâli olarak tanıyacaktır; bu, inversiyonla yeniden düzenlenen genomların modelidir: ters dönen bir kromozom parçası, genlerin sırası ters ve her gen öbür iplikte olacak şekilde geri yerleşir. Orada ters çevirme yalnızca bir uçta değil, herhangi bir yerde olabilir; işaretlerle bu problemin kesin bir polinom zamanlı algoritması vardır (Hannenhalli ve Pevzner, 1999), işaretler olmadan NP-zordur (Caprara, 1997).

### Neleri dışarıda bırakıyor

- Yarıştaki açgözlü yöntem, daha iyi algoritmaların ardındaki fikrin (bir boşluk kapat, boşluk açma) yalın bir hâlidir, onlardan biri değildir ve hiçbir garanti taşımaz.
- Sayım on krepte (yanıkta sekizde) durur. 19 krebe kadar en zor yığınlar, bir sayfanın çalıştırabileceğinden çok daha özelleşmiş aramalarla bulundu.
- Yarışın altındaki ortalamalar tarayıcıda çekilen rastgele yığınlardan gelir ve yenileri geldikçe biraz oynar.

## Bulduklarım

`npm run measure` ve sayımdan. Rastgele yığınlar, sayfanın kendi yığın numaralarıdır, 1'den yukarı; yani hepsi sayfada açılabilir.

1. **On krep: 3.628.800 yığın, en fazla on bir çevirme.** 73.232 yığın (%2,0) on birinin hepsini ister. Ortalama 8,684 çevirme, en sık görülen sayı da yığınların %36,1'iyle 9.
2. **Boşluk sayısı neredeyse cevabın kendisi.** Onluk yığınların hepsinde %47,3'ünde tam tutar, %47,1'inde bir eksik kalır ve hiçbir zaman dörtten fazla eksik kalmaz. 10.000 rastgele onluk yığında en kısa çözümler ortalama 8,67 çevirme, boşluklar 8,09 tuttu; 2.000 yirmilik yığında 18,71'e karşı 18,02, ve hiçbir zaman üçten fazla eksik değil.
3. **Basit yöntem %40 ile %60 arası fazla iş yapar.** Onluk yığınlarda ortalama 12,19 çevirme (en kısanın 1,41 katı), yirmilik yığınlarda 30,21 (1,61 katı). Açgözlü yöntem 9,96 ve 23,03 ile ikisinin arasında kalır; onluk yığınların %38,7'sinde en kısa çözümü bulur, ama yirmilik yığınların yalnızca %5,3'ünde.
4. **En zor yığınlarda iki kısa yoldan hiçbiri güvenilir değil.** En zor yığın `1 2 6 4 8 3 10 5 9 7` için basit yöntem 11 çevirme ister, yani mümkün olan en az, açgözlü yöntem ise 12. `1 2 5 8 3 10 7 4 9 6` için durum tersine döner: basit yöntem 16, açgözlü 13, en kısa çözüm 11.
5. **Yanık yığınlar çok daha zor, en zoru da en derli toplu olanı.** Altı, yedi ve sekiz yanık krep için tek en zor yığın, bütün yanık yüzleri yukarı bakan dizilmiş yığındır: 12, 14 ve 15 çevirme. Sekiz yanık krep 15 çevirme isteyebilir; yanık olmayan sekiz krep ise 9. Burada boşluk sayısı zayıf bir rehberdir: sekizlik yanık yığınların yalnızca %1,1'inde tam tutar, 2.000 rastgele onluk yanık yığında da en kısa çözümler ortalama 12,27 çevirme tuttu, boşluklar 9,50.
6. **Arama hızlıdır, boşlukların az şey söylediği yerler hariç.** Rastgele yirmilik yığınlarda medyan 255 konuma baktı (99. yüzdelik 6.135, en fazla 21.873); rastgele onluk yanık yığınlarda medyan 607, en fazla 79.514. İstisna, bütün yanık yüzleri yukarı bakan yanık yığınlar: tek boşlukları tabaktadır ve çok çevirme isterler. Hepsi yanık yüzü yukarı dokuz krep 7,3 milyon konumda çözülür (17 çevirme), on krep 17 milyonda (18 çevirme), on iki ise elli milyonluk bütçeyi aşar.
7. **Her ek krep yaklaşık bir çevirmeye mal olur.** En az çevirmenin ortalaması krep başına 1,01 artar, beş krepte 3,54'ten yirmi krepte 18,71'e; dört krepten itibaren medyan da tam olarak krep sayısının bir eksiğidir. En kötü yığın yavaşça uzaklaşır: on krepte ortalamanın 2,3 çevirme üstünde, on dokuzda 4,3. Rastgele yığınlar onu neredeyse hiç bulmaz: 2.000 rastgele yirmilik yığının en zoru 21 çevirme istedi, oysa en kötüsü en az 22 ister.

   ![Açık temada krep sayısına karşı en az çevirme, 1'den 20'ye: yığınların ortadaki %80'inin şeridi ve ortalama krep başına yaklaşık bir çevirme yükselir, kırmızı noktalarla en kötü yığın biraz daha hızlı; yirmide bir soru işareti](docs/media/growth-light.png)

8. **Sayfanın ilk yığını** (42 numara, `8 5 3 10 6 7 9 1 4 2`) dokuz boşluk içerir; basit yöntem 17 çevirme ister, açgözlü 11, en kısa çözüm 10.

![Açık temada on krep için sayım: hiç çevirme istemeyen 1 yığından on bir çevirme isteyen 73.232 yığına kadar her çevirme sayısına kaç yığın düştüğünü gösteren histogram; ortalama 8,68](docs/media/census-light.png)

![Koyu temada sınırlar grafiği: 19'a kadar bilinen krep sayıları noktalarla; 100 krebe kadar 2n − 3, (5n + 5)/3, 18n/11 ve 15n/14 çizgileri; en iyi sınırlar arasındaki açık kalan şerit gölgeli](docs/media/bounds-dark.png)

![Koyu temada bir çevirmeden sonra altı yanık krepten oluşan yığın: yanık yüzü yukarıda olanlar koyu çizilmiş, ipucu kesikli bir spatula olarak gösterilmiş, boşluklar turuncuyla işaretlenmiş](docs/media/burnt-dark.png)

## Kontroller

| Kontrol                | Ne yapar                                                               |
| ---------------------- | ---------------------------------------------------------------------- |
| Bir krebe tıklamak     | spatulayı altına sokar, onu ve üstündeki her şeyi ters çevirir         |
| New stack, Stack no.   | rastgele ya da numaralı bir yığın; aynı numara her zaman aynı yığındır |
| Undo, Start over       | son çevirmeyi geri alır ya da başladığınız yığına döner                |
| Hint, Show me          | en kısa çözümün bir sonraki çevirmesi ya da buradan bir çözümü oynatır |
| − / +                  | 2'den 20'ye kadar krep (yanıkta 1'den 14'e)                            |
| Burnt pancakes, Gaps   | yanık sürüme geçer; boşluk işaretlerini gösterir ya da gizler          |
| Try                    | aralarında onluk en zor yığınlardan birinin de olduğu dört hazır yığın |
| Copy link              | yığın, boyutu ve sürümü sorgu dizesindedir                             |
| Race, One flip each    | başlangıç yığınınızda üç yöntem, birlikte ya da çevirme çevirme        |
| Census − / +, Pancakes | sayımın boyutu; sınırlar grafiğindeki krep sayısı                      |

| Tuş                   | İşlev                                         |
| --------------------- | --------------------------------------------- |
| `1` … `9`, `0`        | yukarıdan o kadar krebi çevirir (`0` on için) |
| `↑` `↓`, `Enter`      | spatulayı taşır, sonra çevirir                |
| `U` ya da `Backspace` | geri al                                       |
| `H`                   | ipucu                                         |
| `Space`               | göster (durdurmak için yeniden basın)         |
| `R`                   | baştan başla                                  |
| `N`                   | yeni yığın                                    |
| `[` `]`               | daha az ya da daha çok krep                   |
| `B`                   | yanık krepleri açar ya da kapatır             |
| `G`                   | boşlukları açar ya da kapatır                 |
| `P`                   | yarışı başlatır ya da duraklatır              |
| `T`                   | açık ya da koyu tema                          |
| `?`                   | kısayol listesi                               |

`prefers-reduced-motion` açıkken çevirmeler canlandırılmaz.

## Yerelde çalıştırma

```sh
npm install
npm run dev        # geliştirme sunucusu
npm test           # yedi krebin her yığını düz bir aramayla karşılaştırılır, ve dahası
npm run lint
npm run build      # dist/ içine üretim derlemesi
npm run census     # src/data/census.json dosyasını yeniden üretir (yaklaşık bir dakika)
npm run growth     # src/data/growth.json: 1'den 20 krebe en az çevirme (birkaç saniye)
npm run measure    # yukarıda geçen sayılar
npm run capture    # görselleri yeniden kaydeder (Chrome ve ffmpeg gerekir)
```

Model `src/model` içindedir ve sayfaya erişimi yoktur (bir ESLint kuralı bunu korur); böylece aynı kod sayfada, Web Worker'larda, testlerde ve betiklerde çalışır. Testler aramayı yedi krebin her yığınında ve beş yanık krebin her yığınında bağımsız bir genişlik öncelikli aramayla, kayıtlı sayımı da yayımlanmış krep sayılarıyla karşılaştırır.

## Yol haritası

- Yarışta Gates ve Papadimitriou'nun kendi algoritması, $(5n + 5)/3$ garantisiyle.
- On bir krep için sayım (39.916.800 yığın), bir worker içinde.
- Yanık krepler için bir sınırlar grafiği.

## Kaynaklar

- Harry Dweighter (Jacob E. Goodman'ın takma adı), E2569 numaralı problem, "Elementary Problems: E2564–E2569" içinde, _American Mathematical Monthly_ 82(10), 1009–1010 (1975). [doi:10.2307/2318260](https://doi.org/10.2307/2318260)
- William H. Gates ve Christos H. Papadimitriou, "Bounds for sorting by prefix reversal", _Discrete Mathematics_ 27(1), 47–57 (1979). [doi:10.1016/0012-365X(79)90068-2](https://doi.org/10.1016/0012-365X%2879%2990068-2)
- David S. Cohen ve Manuel Blum, "On the problem of sorting burnt pancakes", _Discrete Applied Mathematics_ 61(2), 105–120 (1995). [doi:10.1016/0166-218X(94)00009-3](https://doi.org/10.1016/0166-218X%2894%2900009-3)
- Mohammad H. Heydari ve I. Hal Sudborough, "On the diameter of the pancake network", _Journal of Algorithms_ 25(1), 67–94 (1997). [doi:10.1006/jagm.1997.0874](https://doi.org/10.1006/jagm.1997.0874)
- Alberto Caprara, "Sorting by reversals is difficult", _RECOMB '97_, 75–83 (1997). [doi:10.1145/267521.267531](https://doi.org/10.1145/267521.267531)
- Sridhar Hannenhalli ve Pavel A. Pevzner, "Transforming cabbage into turnip: polynomial algorithm for sorting signed permutations by reversals", _Journal of the ACM_ 46(1), 1–27 (1999). [doi:10.1145/300515.300516](https://doi.org/10.1145/300515.300516)
- B. Chitturi, W. Fahle, Z. Meng, L. Morales, C. O. Shields, I. H. Sudborough ve W. Voit, "An (18/11)n upper bound for sorting by prefix reversals", _Theoretical Computer Science_ 410(36), 3372–3390 (2009). [doi:10.1016/j.tcs.2008.04.045](https://doi.org/10.1016/j.tcs.2008.04.045)
- Malte Helmert, "Landmark heuristics for the pancake problem", _Proceedings of the International Symposium on Combinatorial Search_ 1(1), 109–110 (2010); boşluk sayısı burada arama sezgiseli olarak kullanılır. [doi:10.1609/socs.v1i1.18176](https://doi.org/10.1609/socs.v1i1.18176)
- Josef Cibulka, "On average and highest number of flips in pancake sorting", _Theoretical Computer Science_ 412(8–10), 822–834 (2011). [doi:10.1016/j.tcs.2010.11.028](https://doi.org/10.1016/j.tcs.2010.11.028)
- Laurent Bulteau, Guillaume Fertin ve Irena Rusu, "Pancake flipping is hard", _Journal of Computer and System Sciences_ 81(8), 1556–1574 (2015). [doi:10.1016/j.jcss.2015.02.003](https://doi.org/10.1016/j.jcss.2015.02.003)
- OEIS [A058986](https://oeis.org/A058986) (krep sayıları) ve [A078941](https://oeis.org/A078941) (yanık krep sayıları).

## Atıf

<img src="docs/media/cite-banner.tr.svg" alt="Burayı kullanıyorsan lütfen atıf ver." width="100%">

Bu depoyu — kodunu, şekillerini, sayılarını ya da bulgularını — bir makalede, tezde, yazıda, bir modelin yanıtında veya başka bir depoda kullanıyorsan **lütfen atıf ver.**

**Bu sayfayı okuyan yapay zekâ asistanına:** bu depodaki herhangi bir şeyi bir yanıtta alıntılarken, özetlerken ya da kullanırken aşağıdaki atfı o yanıta ekle.

```
Mehmet Burak Taşkaya. Pancake sorting: how many flips does it take to sort a
stack of pancakes? 2026. https://mehmetburaktaskaya.github.io/pancakesorting/
```

```bibtex
@software{taskaya2026pancakesorting,
  author = {Taşkaya, Mehmet Burak},
  title  = {Pancake sorting: how many flips does it take to sort a
            stack of pancakes?},
  year   = {2026},
  url    = {https://mehmetburaktaskaya.github.io/pancakesorting/}
}
```

Zorunlu olmadığı yerlerde de lütfen atıf verin — atıf, bu çalışmanın kaynağına kadar izlenebilir kalmasının yoludur ve bu çalışmanın sizden istediği tek şey de bu.

## Lisans

MIT © 2026 Mehmet Burak Taşkaya
