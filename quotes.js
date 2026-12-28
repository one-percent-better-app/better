'use strict';
/* Sprüche des Tages. Neue einfach als Zeile ergänzen.
   SPRUECHE: ohne Namen. ZITATE: mit Namen, sinngemäß ins Deutsche übersetzt. */
const SPRUECHE = [
  "Disziplin heißt: Du machst es auch an den Tagen, an denen du keinen Bock hast.",
  "Motivation bringt dich zum Start. Disziplin bringt dich ins Ziel.",
  "Niemand kommt, um dich zu retten. Steh auf und mach es selbst.",
  "Dein Bett ist bequem. Dein Ziel liegt woanders.",
  "Du bist nicht müde. Du bist nur noch nicht hungrig genug.",
  "Keiner sieht die Arbeit. Alle sehen das Ergebnis.",
  "Mach es müde. Mach es ohne Lust. Aber mach es.",
  "In einem Jahr wirst du dir wünschen, du hättest heute angefangen.",
  "Ausreden verbrennen keine Kalorien und verdienen kein Geld.",
  "Entweder du findest einen Weg oder du findest eine Ausrede.",
  "Während du überlegst, trainiert jemand anderes.",
  "Dein altes Ich will, dass du liegen bleibst. Hör nicht hin.",
  "Der Schmerz der Disziplin wiegt Gramm. Der Schmerz der Reue wiegt Tonnen.",
  "Hör auf zu reden. Zeig Ergebnisse.",
  "Arbeite in Stille. Lass den Erfolg laut sein.",
  "Ein Prozent am Tag. Kein Drama, keine Pause, kein Zurück.",
  "Du brauchst keinen Montag. Du brauchst eine Entscheidung.",
  "Jeder will den Erfolg. Kaum einer will den Alltag dahinter.",
  "Wer mit dem Handy aufwacht, startet den Tag für andere.",
  "Gewinne den Morgen, und der Tag gehört dir.",
  "Sei an schlechten Tagen besser als andere an ihren guten.",
  "Du verlierst nicht, wenn du hinfällst. Du verlierst, wenn du liegen bleibst.",
  "Bequemlichkeit ist der teuerste Luxus, den du dir leisten kannst.",
  "Mach heute, was andere nicht wollen, dann hast du morgen, was andere nicht haben.",
  "Dein Limit ist meistens nur eine Geschichte, die du dir selbst erzählst.",
  "Wenn es leicht wäre, würde es jeder machen.",
  "Hör auf, auf den perfekten Moment zu warten. Nimm diesen.",
  "Du schuldest niemandem eine Erklärung. Nur dir selbst Ergebnisse.",
  "Dein zukünftiges Ich schaut dir gerade zu. Mach es stolz.",
  "Kontrolliere dich selbst, sonst kontrolliert dich alles andere.",
  "Kurzer Spaß, langes Bereuen. Kurzer Schmerz, langer Stolz.",
  "Niemand erinnert sich an den, der fast angefangen hätte.",
  "Lass dein Handy liegen. Dein Leben ist wichtiger als das von Fremden.",
  "Du hast Zeit. Du verschwendest sie nur.",
  "Beständig schlägt talentiert, wenn talentiert nicht beständig ist.",
  "Einmal ausgelassen ist ein Ausrutscher. Zweimal ist der Anfang einer Gewohnheit.",
  "Bau dir ein Leben, von dem du keine Pause brauchst.",
  "Dein Umfeld zieht dich hoch oder runter. Wähle bewusst.",
  "Wenn sie lachen, bist du auf dem richtigen Weg. Mach weiter.",
  "Kein Plan B. Mach Plan A größer.",
  "Die Person, die du sein willst, würde jetzt aufstehen.",
  "Dein Körper kann das. Überzeug deinen Kopf.",
  "Mach die Dinge, vor denen du dich drückst, zuerst.",
  "Fokus heißt: Nein sagen, auch wenn es Spaß machen würde.",
  "Du bist eine Entscheidung von einem anderen Leben entfernt.",
  "Niemand ist zu beschäftigt. Es ist nur eine Frage der Priorität.",
  "Das Leben wird nicht leichter. Du wirst stärker.",
  "Schwitzen, lernen, bauen, schlafen. Wiederholen.",
  "Respekt vor dir selbst beginnt mit gehaltenen Versprechen an dich selbst.",
  "Wenn du dir selbst nicht glaubst, dann sammle heute einen Beweis.",
  "Heute zählt. Nicht irgendwann.",
  "Verliebe dich in den Prozess, dann kommt das Ergebnis von allein.",
  "Der Unterschied zwischen dir und deinem Ziel heißt Wiederholung.",
  "Kalte Dusche, klarer Kopf, keine Ausreden.",
  "Sei besessen oder sei Durchschnitt.",
  "Trainiere, wenn keiner zuschaut. Genau dann zählt es.",
  "Dein Gehirn sucht den leichten Weg. Du bist der Chef.",
  "Hör auf, dich mit anderen zu vergleichen. Schlag dein Ich von gestern.",
  "Schlaf ist kein Aufgeben. Schlaf ist Training für morgen.",
  "Erst die Arbeit, dann das Scrollen.",
  "Angst ist kein Stoppschild. Sie zeigt dir, wo du wachsen kannst.",
  "Große Träume, kleine Schritte, jeden Tag.",
  "Tu es für den Menschen, der du mal werden wolltest.",
  "Ein schlechtes Training schlägt jedes ausgefallene.",
  "Dein Warum muss größer sein als deine Müdigkeit.",
  "Man sieht dir irgendwann an, was du jeden Tag tust.",
  "Geld folgt Wert. Werde wertvoller.",
  "Eine Stunde am Tag sind 365 Stunden im Jahr. Nutze sie.",
  "Sag nicht, dass du es versuchst. Mach es.",
  "Jeder Haken heute ist ein Schlag gegen dein altes Ich.",
  "Keine Nachricht, kein Like, kein Applaus. Trotzdem weitermachen.",
  "Wenn du aufgeben willst, denk daran, wie weit du schon bist.",
  "Der Weg nach oben ist leer, weil die meisten unten umkehren.",
  "Verlier keine zwei Tage hintereinander.",
  "Du musst nicht extrem sein. Du musst konsequent sein.",
  "Was du heute duldest, wird morgen dein Standard.",
  "Setz deinen Standard so hoch, dass Ausreden nicht mehr hinkommen.",
  "Tief durchatmen. Kopf hoch. Nächste Aufgabe.",
  "Druck macht dich kaputt oder stark. Du entscheidest, wie du trainierst.",
  "Komfortzone: schöner Ort, aber dort wächst nichts.",
  "Es ist dein Leben. Hör auf, nur zuzuschauen.",
  "Du kannst müde sein und trotzdem gewinnen.",
  "Weniger planen, mehr machen.",
  "Mit jeder erledigten Aufgabe wirst du schwerer aufzuhalten.",
  "Mach es zur Routine, dann brauchst du keine Willenskraft.",
  "Lass sie zweifeln. Du hast zu tun.",
  "Dein Kontostand, dein Körper, dein Kopf: alles Ergebnisse deiner Gewohnheiten.",
  "Feier kurz. Dann zurück an die Arbeit.",
  "Wer jeden Tag auftaucht, gewinnt am Ende fast automatisch.",
  "Aufgeben tut länger weh als Durchziehen.",
  "Level up. Der Rest kommt nach.",
  "Hör auf deinen Plan, nicht auf deine Laune.",
  "Fünf Minuten anfangen schlägt fünf Stunden nachdenken.",
  "Du bist nicht zu spät dran. Du bist nur noch nicht losgelaufen.",
  "Mach dich selbst so stolz, dass du keinen Applaus brauchst.",
  "Der härteste Gegner wohnt in deinem Kopf. Gewinn heute gegen ihn.",
  "Nicht perfekt. Aber jeden Tag.",
  "Heute ein bisschen unbequem, morgen ein ganzes Stück freier.",
  "Steh auf, als hättest du etwas vor. Denn das hast du.",
  "Keiner kann dich aufhalten, wenn du einfach nicht stehen bleibst.",
];
const ZITATE = {
  "David Goggins": [
    "Bleib hart!",
    "Ich höre nicht auf, wenn ich müde bin. Ich höre auf, wenn ich fertig bin.",
    "Wenn dein Kopf aufgeben will, hast du erst 40 Prozent gegeben.",
  ],
  "Kobe Bryant": [
    "Ruh dich am Ende aus, nicht mittendrin.",
    "Mit faulen Leuten kann ich nichts anfangen. Wir sprechen nicht dieselbe Sprache.",
  ],
  "Michael Jordan": [
    "Ich bin immer wieder gescheitert. Genau deshalb habe ich Erfolg.",
    "Scheitern kann ich akzeptieren. Es nicht zu versuchen, nicht.",
  ],
  "Muhammad Ali": [
    "Wer nicht mutig genug ist, etwas zu riskieren, wird im Leben nichts erreichen.",
  ],
  "Mike Tyson": [
    "Jeder hat einen Plan, bis er eine aufs Maul bekommt.",
  ],
  "Cristiano Ronaldo": [
    "Talent ohne harte Arbeit ist nichts.",
  ],
  "Conor McGregor": [
    "Das ist kein Talent. Das ist harte Arbeit. Das ist Besessenheit.",
  ],
  "Eliud Kipchoge": [
    "Nur wer Disziplin hat, ist im Leben frei.",
    "Kein Mensch ist begrenzt.",
  ],
  "Serena Williams": [
    "Mit Glück hat das nichts zu tun.",
  ],
  "Billie Jean King": [
    "Druck ist ein Privileg.",
  ],
  "Wayne Gretzky": [
    "Du verfehlst 100 Prozent der Schüsse, die du nicht abgibst.",
  ],
  "Arnold Schwarzenegger": [
    "Die letzten drei, vier Wiederholungen lassen den Muskel wachsen.",
  ],
  "Dwayne „The Rock“ Johnson": [
    "Bei Erfolg geht es nicht immer um Größe. Es geht um Beständigkeit.",
  ],
  "Jocko Willink": [
    "Disziplin ist Freiheit.",
  ],
  "Elon Musk": [
    "Ist etwas wichtig genug, machst du es, auch wenn die Chancen schlecht stehen.",
    "Wenn nichts schiefgeht, bist du nicht innovativ genug.",
  ],
  "Warren Buffett": [
    "Die beste Investition ist die in dich selbst.",
    "Heute sitzt jemand im Schatten, weil vor langer Zeit jemand einen Baum gepflanzt hat.",
  ],
  "Steve Jobs": [
    "Deine Zeit ist begrenzt. Verschwende sie nicht mit dem Leben eines anderen.",
  ],
  "Mark Cuban": [
    "Arbeite, als wollte dir jemand rund um die Uhr alles wegnehmen.",
  ],
  "James Clear": [
    "Jede Handlung ist eine Stimme für den Menschen, der du werden willst.",
  ],
  "Eric Thomas": [
    "Wenn du Erfolg so sehr willst wie Luft zum Atmen, wirst du ihn haben.",
  ],
  "Denzel Washington": [
    "Wenn du fällst, dann fall nach vorn.",
  ],
  "Rocky Balboa": [
    "Es zählt, wie viel du einstecken kannst und trotzdem weitergehst.",
  ],
};
const QUOTES = [
  ...SPRUECHE.map(text => ({ text })),
  ...Object.entries(ZITATE).flatMap(([name, list]) => list.map(text => ({ text, name }))),
];

/* Jeden Tag ein anderes Zitat. Die Schrittweite ist teilerfremd zur Anzahl,
   dadurch kommt jedes Zitat genau einmal dran, bevor eines wiederkehrt. */
function quoteFor(date) {
  const n = QUOTES.length, gcd = (a, b) => b ? gcd(b, a % b) : a;
  let step = 47;
  while (gcd(step, n) !== 1) step++;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  return QUOTES[(day * step) % n];
}
