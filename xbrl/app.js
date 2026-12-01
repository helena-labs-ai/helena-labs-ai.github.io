/* Interface du Générateur XBRL — uniquement du JavaScript natif. */
(function () {
  "use strict";

  var catalogue = window.CATALOG;
  var core = window.XbrlCore;
  var parModele = {};
  (catalogue.modeles || []).forEach(function (m) { parModele[m.id] = m; });

  var selection = null;
  var modeleEl = document.getElementById("modeles");
  var choisiEl = document.getElementById("modele-choisi");
  var btnModele = document.getElementById("dl-modele");
  var btnExemple = document.getElementById("dl-exemple");
  var zone = document.getElementById("zone");
  var input = document.getElementById("fichier");
  var etat = document.getElementById("etat");
  var resultats = document.getElementById("resultats");
  var messages = document.getElementById("messages");
  var corps = document.querySelector("#apercu tbody");
  var btnXbrl = document.getElementById("dl-xbrl");
  var btnRapport = document.getElementById("dl-rapport");

  function message(texte, classe) {
    var li = document.createElement("li");
    li.className = classe || "";
    li.textContent = texte;
    messages.appendChild(li);
  }

  function effacerResultat() {
    messages.textContent = "";
    corps.textContent = "";
    resultats.style.display = "none";
    [btnXbrl, btnRapport].forEach(function (b) {
      if (b._url) { URL.revokeObjectURL(b._url); b._url = null; }
      b.hidden = true;
      b.onclick = null;
    });
  }

  (catalogue.modeles || []).forEach(function (m) {
    var label = document.createElement("label");
    label.className = "carte";
    label.dataset.id = m.id;
    var radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "modele";
    radio.value = m.id;
    var tag = document.createElement("span");
    tag.className = "tag mono";
    tag.textContent = m.periode === "duration" ? "EXERCICE" : "INSTANT";
    var titre = document.createElement("b");
    titre.textContent = m.titre;
    var court = document.createElement("small");
    court.textContent = m.court;
    label.appendChild(radio);
    label.appendChild(tag);
    label.appendChild(titre);
    label.appendChild(court);
    radio.addEventListener("change", function () {
      selection = m;
      Array.prototype.forEach.call(modeleEl.querySelectorAll(".carte"), function (c) {
        c.classList.toggle("selectionnee", c.dataset.id === m.id);
      });
      choisiEl.textContent = "Modèle choisi : " + m.titre + ".";
      btnModele.disabled = false;
      btnExemple.disabled = false;
      effacerResultat();
      etat.textContent = "";
    });
    modeleEl.appendChild(label);
  });

  function telechargerModele(exemple) {
    if (!selection) return;
    var a = document.createElement("a");
    a.href = "modeles/" + (exemple ? "exemple_" : "") + selection.id + ".xlsx";
    a.download = (exemple ? "exemple_" : "") + selection.id + ".xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  btnModele.addEventListener("click", function () { telechargerModele(false); });
  btnExemple.addEventListener("click", function () { telechargerModele(true); });

  function preparer(bouton, contenu, type, nom) {
    if (bouton._url) URL.revokeObjectURL(bouton._url);
    bouton._url = URL.createObjectURL(new Blob([contenu], { type: type }));
    bouton.hidden = false;
    bouton.onclick = function () {
      var a = document.createElement("a");
      a.href = bouton._url;
      a.download = nom;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
  }

  function slug(txt) {
    return String(txt || "entite").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "entite";
  }

  function fmt(v) {
    if (v === null || v === undefined || v === "") return "—";
    try { return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(v); }
    catch (e) { return String(v); }
  }

  async function traiter(fichier) {
    effacerResultat();
    resultats.style.display = "block";
    var ext = (fichier.name.split(".").pop() || "").toLowerCase();
    if (ext === "xls") {
      etat.textContent = "Ancien format .xls non pris en charge : enregistre-le en .xlsx puis recommence.";
      message("✖ Format refusé : enregistre-le en .xlsx.", "erreur");
      return;
    }
    if (ext !== "xlsx") {
      etat.textContent = "Format non pris en charge. Choisis un fichier .xlsx.";
      message("✖ Format refusé : seul le format .xlsx est accepté.", "erreur");
      return;
    }
    if (!selection) {
      etat.textContent = "Choisis d'abord l'état financier à l'étape 1.";
      message("✖ Aucun état financier sélectionné.", "erreur");
      return;
    }

    try {
      etat.textContent = "Lecture et contrôle du fichier…";
      var tampon = await fichier.arrayBuffer();
      var analyse = await core.parseWorkbook(tampon, window.JSZip);
      var validation = core.validate(selection, analyse);

      validation.erreurs.forEach(function (e) {
        message("✖ " + e.message + (e.cellule ? " (" + e.cellule + ")" : ""), "erreur");
      });
      validation.avertissements.forEach(function (a) {
        message("⚠ " + a.message + (a.cellule ? " (" + a.cellule + ")" : ""), "attention");
      });
      if (!validation.erreurs.length) {
        message("✔ Aucune erreur bloquante : l'instance XBRL peut être générée.", "ok");
      }

      (selection.lignes || []).forEach(function (ligne) {
        var v = validation.valeurs[ligne.concept] || { N: null, N1: null };
        var tr = document.createElement("tr");
        if (ligne.type === "total") tr.className = "total";
        [ligne.concept, ligne.fr, fmt(v.N), fmt(v.N1)].forEach(function (txt, i) {
          var td = document.createElement("td");
          if (i >= 2) td.className = "val";
          td.textContent = txt;
          tr.appendChild(td);
        });
        corps.appendChild(tr);
      });

      if (!validation.erreurs.length) {
        var prefixe = catalogue.taxonomie.prefixe || "ifrs-full";
        var xml = core.buildInstance(catalogue, selection, analyse, validation.valeurs);
        var nbFaits = (xml.match(new RegExp("^  <" + prefixe + ":", "gm")) || []).length;
        var rapport = core.buildReport(selection, analyse.entite, validation, nbFaits);
        var fin = String(analyse.entite.fin || "date").replace(/[\/ :]/g, "-");
        var base = slug(analyse.entite.nom) + "_" + selection.id + "_" + fin;
        preparer(btnXbrl, xml, "application/xbrl+xml;charset=utf-8", base + ".xbrl");
        preparer(btnRapport, rapport, "text/plain;charset=utf-8", base + "_rapport.txt");
        etat.textContent = "Contrôle terminé : " + validation.erreurs.length + " erreur(s), " +
          validation.avertissements.length + " avertissement(s), " + nbFaits + " fait(s).";
      } else {
        etat.textContent = "Contrôle terminé : " + validation.erreurs.length + " erreur(s) à corriger dans le fichier Excel.";
      }
    } catch (err) {
      etat.textContent = "Lecture impossible : " + (err && err.message ? err.message : String(err));
      message("✖ " + etat.textContent, "erreur");
    }
  }

  zone.addEventListener("click", function (e) { if (e.target !== input) input.click(); });
  input.addEventListener("click", function (e) { e.stopPropagation(); });
  input.addEventListener("change", function () {
    if (input.files && input.files[0]) traiter(input.files[0]);
    input.value = "";
  });
  zone.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
  });
  ["dragenter", "dragover"].forEach(function (n) {
    zone.addEventListener(n, function (e) { e.preventDefault(); zone.classList.add("survol"); });
  });
  ["dragleave", "drop"].forEach(function (n) {
    zone.addEventListener(n, function (e) { e.preventDefault(); zone.classList.remove("survol"); });
  });
  zone.addEventListener("drop", function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) traiter(e.dataTransfer.files[0]);
  });
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("drop", function (e) { e.preventDefault(); });

  (function () {
    var r = document.documentElement, bt = document.getElementById("b-theme");
    function noir() {
      var t = r.getAttribute("data-theme");
      return t === "noir" || (!t && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    }
    function label() {
      bt.textContent = noir() ? "☀" : "☾";
      bt.setAttribute("aria-label", noir() ? "Passer en clair" : "Passer en noir");
    }
    bt.addEventListener("click", function () {
      r.setAttribute("data-theme", noir() ? "blanc" : "noir");
      label();
    });
    label();
  })();
})();
