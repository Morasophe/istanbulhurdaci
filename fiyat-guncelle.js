// Küresel metal fiyatlarını (LME resmi kapanış, USD/ton) çekip kuresel-fiyatlar.js dosyasına yazar.
// Çalıştırmak için:  node fiyat-guncelle.js
// Site bu dosyayı okur; TL/kg çevrimini ve "fark" indirimini index.html yapar.
const fs = require("fs");
const path = require("path");

const KAYNAK = "https://www.westmetall.com/en/markdaten.php";
const METALLER = { bakir: "Copper", kalay: "Tin", kursun: "Lead", cinko: "Zinc", aluminyum: "Aluminium", nikel: "Nickel" };

(async () => {
  const html = await (await fetch(KAYNAK, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
  const bas = html.indexOf("Official LME-Prices");
  if (bas < 0) throw new Error("Fiyat tablosu bulunamadı; sayfa yapısı değişmiş olabilir.");
  const tablo = html.slice(bas, html.indexOf("</table>", bas));
  const tarih = (tablo.match(/(\d{1,2})\.\s*([A-Za-z]+)\s*(\d{4})/) || [])[0] || "";
  const duz = tablo.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

  const usdTon = {};
  for (const [anahtar, ad] of Object.entries(METALLER)) {
    const m = duz.match(new RegExp(ad + "\\s+([\\d,]+\\.\\d+)"));   // ilk sütun: nakit kapanış
    const deger = m ? parseFloat(m[1].replace(/,/g, "")) : NaN;
    if (!(deger > 100 && deger < 500000)) throw new Error(ad + " fiyatı okunamadı (" + (m && m[1]) + ")");
    usdTon[anahtar] = deger;
  }

  const veri = { borsaTarihi: tarih, cekildi: new Date().toISOString(), usdTon };
  fs.writeFileSync(path.join(__dirname, "kuresel-fiyatlar.js"),
    "// Bu dosya fiyat-guncelle.js tarafından otomatik yazılır; elle değiştirme.\nwindow.KURESEL = " +
    JSON.stringify(veri, null, 2) + ";\n");
  console.log("Güncellendi (" + tarih + "):", usdTon);
})().catch(e => { console.error("HATA:", e.message); process.exit(1); });
