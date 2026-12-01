/* Générateur XBRL — noyau partagé navigateur / Node (UMD, sans module ES). */
(function (root, factory) {
  "use strict";
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.XbrlCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var NS = {
    xbrli: "http://www.xbrl.org/2003/instance",
    link: "http://www.xbrl.org/2003/linkbase",
    iso4217: "http://www.xbrl.org/2003/iso4217"
  };

  function localName(noeud) {
    if (!noeud) return "";
    var n = noeud.localName || noeud.nodeName || "";
    var p = n.indexOf(":");
    return p >= 0 ? n.slice(p + 1) : n;
  }

  function enfants(noeud, nom) {
    var out = [];
    if (!noeud || !noeud.childNodes) return out;
    for (var i = 0; i < noeud.childNodes.length; i++) {
      var n = noeud.childNodes[i];
      if (n.nodeType === 1 && localName(n) === nom) out.push(n);
    }
    return out;
  }

  function premier(noeud, nom) {
    var l = enfants(noeud, nom);
    return l.length ? l[0] : null;
  }

  function descendants(noeud, nom, acc) {
    acc = acc || [];
    if (!noeud || !noeud.childNodes) return acc;
    for (var i = 0; i < noeud.childNodes.length; i++) {
      var n = noeud.childNodes[i];
      if (n.nodeType === 1) {
        if (localName(n) === nom) acc.push(n);
        descendants(n, nom, acc);
      }
    }
    return acc;
  }

  function texte(noeud) {
    if (!noeud) return "";
    if (typeof noeud.textContent === "string" && noeud.textContent.length) return noeud.textContent;
    return noeud.nodeValue || "";
  }

  function documentXml(source, DOMParserLib) {
    var DP = DOMParserLib || (root && root.DOMParser) ||
      (typeof DOMParser !== "undefined" ? DOMParser : null);
    if (!DP) throw new Error("DOMParser n'est pas disponible dans cet environnement.");
    var doc = new DP().parseFromString(source, "application/xml");
    var errs = descendants(doc.documentElement, "parsererror");
    if (localName(doc.documentElement) === "parsererror") errs.unshift(doc.documentElement);
    if (errs.length) throw new Error("XML illisible : " + texte(errs[0]).slice(0, 200));
    return doc;
  }

  function nombre(txt) {
    if (txt === null || txt === undefined) return null;
    var s = String(txt).trim();
    if (!s) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function pad2(n) { return String(n).padStart(2, "0"); }

  function dateInfo(valeur) {
    if (valeur === null || valeur === undefined || valeur === "") return null;
    if (typeof valeur === "number") {
      var ms = Math.round((valeur - 25569) * 86400000);
      if (!isFinite(ms)) return null;
      var d = new Date(ms);
      return dateInfo(d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate()));
    }
    if (typeof valeur !== "string") return null;
    var s = valeur.trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (m) return dateParties(+m[1], +m[2], +m[3]);
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    if (m) return dateParties(+m[3], +m[2], +m[1]);
    return null;
  }

  function dateParties(a, b, c) {
    var d = new Date(Date.UTC(a, b - 1, c));
    if (isNaN(d.getTime()) || d.getUTCFullYear() !== a || d.getUTCMonth() !== b - 1 || d.getUTCDate() !== c) return null;
    return {
      iso: a + "-" + pad2(b) + "-" + pad2(c),
      annee: a, mois: b, jour: c,
      temps: d.getTime()
    };
  }

  function decalerAnnee(iso, delta) {
    var d = dateInfo(iso);
    if (!d) return "";
    var a = d.annee + delta;
    var dernier = new Date(Date.UTC(a, d.mois, 0)).getUTCDate();
    return a + "-" + pad2(d.mois) + "-" + pad2(Math.min(d.jour, dernier));
  }

  function mod97(chaine) {
    var r = 0;
    for (var i = 0; i < chaine.length; i++) {
      var ch = chaine.charAt(i);
      if (ch < "0" || ch > "9") return -1;
      r = (r * 10 + (ch.charCodeAt(0) - 48)) % 97;
    }
    return r;
  }

  function leiValide(id) {
    if (typeof id !== "string") return false;
    var s = id.trim().toUpperCase();
    if (!/^[A-Z0-9]{20}$/.test(s)) return false;
    var developpe = s.replace(/[A-Z]/g, function (c) { return String(c.charCodeAt(0) - 55); });
    return mod97(developpe) === 1;
  }

  function formatNb(n) {
    if (n === null || n === undefined) return "non renseigné";
    try {
      return new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
    } catch (e) {
      return String(Math.round(n * 100) / 100);
    }
  }

  function plainDecimal(n) {
    var s = Number(n).toFixed(2).replace(/0+$/, "");
    if (s.charAt(s.length - 1) === ".") s = s.slice(0, -1);
    if (s === "-0" || s === "") return "0";
    return s;
  }

  function normaliser(txt) {
    return String(txt || "").trim().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function cheminFeuille(relsXml) {
    var doc = documentXml(relsXml);
    var out = {};
    var rels = descendants(doc.documentElement, "Relationship");
    rels.forEach(function (r) {
      var cible = (r.getAttribute("Target") || "").replace(/\\/g, "/");
      if (cible.charAt(0) === "/") cible = cible.slice(1);
      else if (cible.indexOf("xl/") !== 0) cible = "xl/" + cible;
      out[r.getAttribute("Id")] = cible.replace(/\.\.\//g, "");
    });
    return out;
  }

  function lireSharedStrings(xml) {
    if (!xml) return [];
    var doc = documentXml(xml);
    return descendants(doc.documentElement, "si").map(function (si) {
      return descendants(si, "t").map(texte).join("");
    });
  }

  function lireCellule(c, partages) {
    var t = c.getAttribute("t") || "n";
    var vNode = premier(c, "v");
    var brut = vNode ? texte(vNode) : "";
    var version = {
      ref: c.getAttribute("r") || "",
      estTexte: false,
      brut: brut,
      style: c.getAttribute("s") || "",
      formule: premier(c, "f") ? texte(premier(c, "f")) : null,
      valeur: null
    };
    if (t === "s") {
      version.estTexte = true;
      version.valeur = partages[parseInt(brut, 10)] || "";
    } else if (t === "inlineStr") {
      version.estTexte = true;
      version.valeur = descendants(c, "t").map(texte).join("");
    } else if (t === "str" || t === "e" || t === "b") {
      version.estTexte = true;
      version.valeur = t === "b" ? (brut === "1" ? "TRUE" : "FALSE") : brut;
    } else {
      version.valeur = brut === "" ? null : nombre(brut);
    }
    return version;
  }

  function lireFeuille(xml, partages) {
    var doc = documentXml(xml);
    var cellules = {};
    var lignes = {};
    descendants(doc.documentElement, "c").forEach(function (c) {
      var cellule = lireCellule(c, partages);
      cellules[cellule.ref] = cellule;
      var m = /^([A-Z]+)(\d+)$/.exec(cellule.ref);
      if (m) {
        if (!lignes[m[2]]) lignes[m[2]] = {};
        lignes[m[2]][m[1]] = cellule;
      }
    });
    return { cellules: cellules, lignes: lignes };
  }

  function texteCellule(feuille, ref) {
    var c = feuille.cellules[ref];
    return c ? String(c.valeur === null ? "" : c.valeur).trim() : "";
  }

  function celluleParCle(feuille, cle, libelles) {
    var i;
    for (i in feuille.lignes) {
      if (!Object.prototype.hasOwnProperty.call(feuille.lignes, i)) continue;
      var row = feuille.lignes[i];
      if (texteCellule(feuille, "C" + i) === cle) return { cellule: row.B || null, ref: "B" + i };
    }
    for (i in feuille.lignes) {
      if (!Object.prototype.hasOwnProperty.call(feuille.lignes, i)) continue;
      var libelle = normaliser(texteCellule(feuille, "A" + i));
      if (libelle && libelles[cle] && libelles[cle].some(function (mot) { return libelle.indexOf(mot) >= 0; })) {
        return { cellule: feuille.lignes[i].B || null, ref: "B" + i };
      }
    }
    return { cellule: null, ref: null };
  }

  async function parseWorkbook(arrayBuffer, JSZipLib) {
    if (!JSZipLib || typeof JSZipLib.loadAsync !== "function") {
      throw new Error("La bibliothèque JSZip est nécessaire pour lire le fichier Excel.");
    }
    var zip = await JSZipLib.loadAsync(arrayBuffer);
    async function lire(nom) {
      var f = zip.file(nom);
      return f ? await f.async("string") : null;
    }
    var workbookXml = await lire("xl/workbook.xml");
    var relsXml = await lire("xl/_rels/workbook.xml.rels");
    if (!workbookXml || !relsXml) throw new Error("Ce fichier n'est pas un classeur .xlsx lisible.");
    var rels = cheminFeuille(relsXml);
    var partages = lireSharedStrings(await lire("xl/sharedStrings.xml"));
    var wbDoc = documentXml(workbookXml);
    var chemins = {};
    descendants(wbDoc.documentElement, "sheet").forEach(function (s) {
      var rid = null;
      for (var i = 0; i < s.attributes.length; i++) {
        var a = s.attributes.item(i);
        if (localName(a) === "id" || a.name === "r:id") { rid = a.value; break; }
      }
      var cible = rels[rid];
      if (cible) chemins[s.getAttribute("name")] = cible;
    });

    async function feuille(nom) {
      var chemin = chemins[nom];
      if (!chemin) return null;
      var xml = await lire(chemin);
      return xml ? lireFeuille(xml, partages) : null;
    }

    var ent = await feuille("Entité");
    if (!ent) throw new Error("L'onglet « Entité » est absent du classeur.");
    var donnees = await feuille("Données");
    if (!donnees) throw new Error("L'onglet « Données » est absent du classeur.");

    var libellesEntite = {
      "entity.nom": ["denomination", "nom"],
      "entity.id": ["identifiant"],
      "entity.devise": ["devise"],
      "entity.unite": ["unite"],
      "entity.debut": ["debut"],
      "entity.fin": ["cloture", "fin"]
    };
    var cles = ["entity.nom", "entity.id", "entity.devise", "entity.unite", "entity.debut", "entity.fin"];
    var entite = { nom: "", id: "", devise: "", unite: "", debut: "", fin: "" };
    var cellulesEntite = {};
    cles.forEach(function (cle) {
      var trouve = celluleParCle(ent, cle, libellesEntite);
      if (!trouve.cellule || trouve.cellule.valeur === null) return;
      var brut = trouve.cellule.valeur;
      cellulesEntite[cle] = "Entité!" + trouve.ref;
      if (cle === "entity.debut" || cle === "entity.fin") {
        var d = dateInfo(brut);
        entite[cle === "entity.fin" ? "fin" : "debut"] = d ? d.iso : String(brut).trim();
      } else {
        entite[cle.replace("entity.", "")] = String(brut).trim();
      }
    });

    var ligneEntete = null;
    Object.keys(donnees.lignes).forEach(function (r) {
      if (ligneEntete === null && normaliser(texteCellule(donnees, "A" + r)) === "code ifrs") ligneEntete = +r;
    });
    if (ligneEntete === null) ligneEntete = 4;

    var lignes = {};
    Object.keys(donnees.lignes).forEach(function (r) {
      var rang = +r;
      if (rang <= ligneEntete) return;
      var code = texteCellule(donnees, "A" + rang);
      if (!code || lignes[code]) return;
      var type = normaliser(texteCellule(donnees, "E" + rang)).indexOf("total") >= 0 ? "total" : "saisie";
      var ligne = {
        type: type,
        libelle: texteCellule(donnees, "B" + rang),
        N: null, N1: null,
        totalCached: { N: null, N1: null },
        cell: { N: "Données!C" + rang, N1: "Données!D" + rang },
        texte: { N: null, N1: null }
      };
      [["C", "N"], ["D", "N1"]].forEach(function (p) {
        var col = p[0], cle = p[1];
        var c = donnees.cellules[col + rang];
        if (!c || c.valeur === null) return;
        if (c.estTexte) {
          var s = String(c.valeur).trim();
          if (!s) return;
          if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) {
            var n = nombre(s);
            ligne[cle] = n;
            if (type === "total") ligne.totalCached[cle] = n;
          } else {
            ligne.texte[cle] = s;
          }
        } else {
          ligne[cle] = c.valeur;
          if (type === "total") ligne.totalCached[cle] = c.valeur;
        }
      });
      lignes[code] = ligne;
    });

    return {
      entite: entite,
      lignes: lignes,
      cellulesEntite: cellulesEntite
    };
  }

  function validate(model, parsed) {
    var erreurs = [], avertissements = [], valeurs = {};
    function err(code, message, cellule) { erreurs.push({ code: code, message: message, cellule: cellule || null }); }
    function warn(code, message, cellule) { avertissements.push({ code: code, message: message, cellule: cellule || null }); }
    var ent = (parsed && parsed.entite) || {};
    var ce = (parsed && parsed.cellulesEntite) || {};
    var lignes = (parsed && parsed.lignes) || {};

    if (!ent.nom || !String(ent.nom).trim()) {
      err("entite.nom", "Le nom de l'entité est obligatoire. Remplis la cellule « Dénomination » de l'onglet Entité.", ce["entity.nom"]);
    }
    if (!/^[A-Z]{3}$/.test(ent.devise || "")) {
      err("entite.devise", "La devise doit être un code ISO de trois lettres majuscules, par exemple EUR.", ce["entity.devise"]);
    }
    if (["unités", "milliers", "millions"].indexOf(ent.unite) < 0) {
      err("entite.unite", "L'unité doit valoir « unités », « milliers » ou « millions ».", ce["entity.unite"]);
    }
    var id = String(ent.id || "").trim();
    if (!id) {
      err("entite.id", "L'identifiant de l'entité est obligatoire.", ce["entity.id"]);
    } else if (/^[A-Za-z0-9]{20}$/.test(id)) {
      if (!leiValide(id)) {
        err("entite.id.lei", "La clé de contrôle de l'identifiant LEI « " + id + " » est incorrecte : vérifie les deux derniers caractères.", ce["entity.id"]);
      }
    } else {
      warn("entite.id.nonlei", "L'identifiant ne comporte pas 20 caractères alphanumériques : il sera traité comme un identifiant non-LEI.", ce["entity.id"]);
    }

    var fin = dateInfo(ent.fin);
    if (!fin) {
      err("date.fin", "La date de clôture est obligatoire et doit être une date (AAAA-MM-JJ ou JJ/MM/AAAA).", ce["entity.fin"]);
    }
    var debut = null;
    if (model.periode === "duration") {
      debut = dateInfo(ent.debut);
      if (!debut) {
        err("date.debut", "Le début de l'exercice est obligatoire pour ce modèle et doit être une date (AAAA-MM-JJ ou JJ/MM/AAAA).", ce["entity.debut"]);
      } else if (fin && debut.temps >= fin.temps) {
        err("date.ordre", "Le début de l'exercice (" + debut.iso + ") doit être antérieur à la date de clôture (" + fin.iso + ").", ce["entity.debut"]);
      } else if (fin) {
        var jours = Math.round((fin.temps - debut.temps) / 86400000);
        if (jours < 300 || jours > 380) {
          warn("date.duree", "L'exercice couvre " + jours + " jours : vérifie qu'il s'agit bien d'une période annuelle (300 à 380 jours attendus).", ce["entity.debut"]);
        }
      }
    }

    Object.keys(lignes).forEach(function (code) {
      var l = lignes[code];
      [["N", "N"], ["N1", "N1"]].forEach(function (p) {
        var txt = l.texte && l.texte[p[0]];
        if (txt) {
          err("valeur.texte", "La cellule " + l.cell[p[1]] + " (« " + (l.libelle || code) + " ») contient du texte au lieu d'un nombre : « " + txt + " ». Les nombres s'écrivent sans espace ni virgule.", l.cell[p[1]]);
        }
      });
      valeurs[code] = { N: l.N === undefined ? null : l.N, N1: l.N1 === undefined ? null : l.N1 };
    });

    var definitions = {};
    (model.lignes || []).forEach(function (l) { definitions[l.concept] = l; });
    var memo = {};
    function calculer(code, col, vus) {
      var l = lignes[code];
      if (!l) return null;
      var cleMemo = code + "|" + col;
      if (Object.prototype.hasOwnProperty.call(memo, cleMemo)) return memo[cleMemo];
      if (l.type !== "total") return valeurs[code] ? valeurs[code][col] : null;
      if (vus.indexOf(code) >= 0) return null;
      var somme = 0, present = false;
      var detail = (definitions[code] && definitions[code].somme) || l.somme || [];
      detail.forEach(function (item) {
        var signe = 1, c = String(item);
        if (c.charAt(0) === "-") { signe = -1; c = c.slice(1); }
        var v = calculer(c, col, vus.concat([code]));
        if (v !== null && v !== undefined && isFinite(v)) { somme += signe * v; present = true; }
      });
      var resultat = present ? round2(somme) : null;
      memo[cleMemo] = resultat;
      return resultat;
    }

    Object.keys(lignes).forEach(function (code) {
      var l = lignes[code];
      if (l.type !== "total") return;
      ["N", "N1"].forEach(function (col) {
        var calcule = calculer(code, col, []);
        valeurs[code][col] = calcule;
        var cache = l.totalCached ? l.totalCached[col] : null;
        if (calcule !== null && cache !== null && Math.abs(cache - calcule) > 0.01) {
          var ref = l.cell[col === "N" ? "N" : "N1"];
          err("total.cache", "Le total « " + (l.libelle || code) + " » en " + col + " enregistre " + formatNb(cache) + " dans le fichier, mais les détails donnent " + formatNb(calcule) + ". Laisse les totaux se recalculer.", ref);
        }
      });
    });

    function valeur(code, col) {
      return valeurs[code] ? valeurs[code][col] : null;
    }
    function somme(codes, col) {
      var s = 0, present = false;
      codes.forEach(function (c) {
        var v = valeur(String(c).replace(/^-/, ""), col);
        var signe = String(c).charAt(0) === "-" ? -1 : 1;
        if (v !== null && isFinite(v)) { s += signe * v; present = true; }
      });
      return present ? round2(s) : null;
    }

    (model.controles || []).forEach(function (ctrl) {
      ["N", "N1"].forEach(function (col) {
        var gauche, droite;
        if (ctrl.egal_somme) {
          gauche = valeur(ctrl.egal_somme[0], col);
          droite = somme(ctrl.egal_somme[1], col);
        } else {
          gauche = valeur(ctrl.egal[0], col);
          droite = valeur(ctrl.egal[1], col);
        }
        if (ctrl.si_present && (gauche === null || gauche === undefined)) return;
        if (gauche === null && droite === null) return;
        var g = gauche === null ? 0 : gauche;
        var d = droite === null ? 0 : droite;
        var ecart = round2(g - d);
        if (Math.abs(ecart) > 0.01) {
          err("controle." + ctrl.id, "Contrôle « " + ctrl.libelle + " » : en " + col + ", " + formatNb(gauche) + " contre " + formatNb(droite) + ", soit un écart de " + formatNb(Math.abs(ecart)) + ".", null);
        }
      });
    });

    if (!Object.keys(valeurs).some(function (c) { return valeur(c, "N") !== null; })) {
      err("valeurs.vides", "Aucune valeur n'est renseignée en colonne N : remplis au moins une cellule jaune du modèle.", null);
    }

    if (model.id === "bilan" || model.id === "resultat") {
      var exemptions = /^(RetainedEarnings|OtherReserves|NoncontrollingInterests|ProfitLossAttributable|FinanceIncome|OtherIncome)/;
      Object.keys(lignes).forEach(function (code) {
        var l = lignes[code];
        if (l.type === "total" || exemptions.test(code)) return;
        ["N", "N1"].forEach(function (col) {
          var v = valeur(code, col);
          if (v !== null && v < 0) {
            warn("valeur.negative", "La valeur de « " + (l.libelle || code) + " » en " + col + " est négative (" + formatNb(v) + "). Vérifie le signe saisi.", l.cell[col === "N" ? "N" : "N1"]);
          }
        });
      });
    }

    if (!Object.keys(valeurs).some(function (c) { return valeur(c, "N1") !== null; })) {
      warn("comparatif.absent", "Aucune valeur n'est renseignée en colonne N-1 : pas de comparatif.", null);
    }

    return { erreurs: erreurs, avertissements: avertissements, valeurs: valeurs };
  }

  function buildInstance(catalogue, model, parsed, valeurs) {
    var tax = catalogue.taxonomie || {};
    var pfx = tax.prefixe || "ifrs-full";
    var ent = parsed.entite || {};
    var devise = /^[A-Z]{3}$/.test(ent.devise || "") ? ent.devise : "EUR";
    var fin = dateInfo(ent.fin) || dateInfo("1970-01-01");
    var debut = dateInfo(ent.debut);
    var scheme = leiValide(ent.id)
      ? "http://standards.iso.org/iso/17442"
      : "https://helena-labs-ai.github.io/xbrl/identifiant";
    var identifiant = String(ent.id || "inconnu");

    function esc(s) {
      return String(s === null || s === undefined ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    }

    var x = [];
    x.push('<?xml version="1.0" encoding="UTF-8"?>');
    x.push('<xbrli:xbrl xmlns:xbrli="' + NS.xbrli + '" xmlns:link="' + NS.link +
      '" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:iso4217="' + NS.iso4217 +
      '" xmlns:' + pfx + '="' + esc(tax.namespace || "") + '">');
    x.push('  <link:schemaRef xlink:type="simple" xlink:href="' + esc(tax.schemaRef || "") + '"/>');

    function contexte(id, intraPeriode) {
      x.push('  <xbrli:context id="' + esc(id) + '">');
      x.push('    <xbrli:entity>');
      x.push('      <xbrli:identifier scheme="' + scheme + '">' + esc(identifiant) + '</xbrli:identifier>');
      x.push('    </xbrli:entity>');
      x.push('    <xbrli:period>');
      intraPeriode.forEach(function (ligne) { x.push('      ' + ligne); });
      x.push('    </xbrli:period>');
      x.push('  </xbrli:context>');
    }
    function instant(date) { return ['<xbrli:instant>' + esc(date) + '</xbrli:instant>']; }
    function duree(debutIso, finIso) {
      return [
        '<xbrli:startDate>' + esc(debutIso) + '</xbrli:startDate>',
        '<xbrli:endDate>' + esc(finIso) + '</xbrli:endDate>'
      ];
    }

    contexte("I_N", instant(fin.iso));
    contexte("I_N1", instant(decalerAnnee(fin.iso, -1)));
    if (debut) {
      contexte("I_N_debut", instant(debut.iso));
      contexte("I_N1_debut", instant(decalerAnnee(debut.iso, -1)));
    }
    if (model.periode === "duration" && debut) {
      contexte("D_N", duree(debut.iso, fin.iso));
      contexte("D_N1", duree(decalerAnnee(debut.iso, -1), decalerAnnee(fin.iso, -1)));
    }

    x.push('  <xbrli:unit id="U_' + devise + '">');
    x.push('    <xbrli:measure>iso4217:' + devise + '</xbrli:measure>');
    x.push('  </xbrli:unit>');

    if (model.periode === "duration" && debut) {
      var nomFact = pfx + ":NameOfReportingEntityOrOtherMeansOfIdentification";
      x.push('  <' + nomFact + ' contextRef="D_N">' + esc(ent.nom || "") + '</' + nomFact + '>');
    }

    var facteur = ent.unite === "millions" ? 1000000 : (ent.unite === "milliers" ? 1000 : 1);
    var tousEntiers = true;
    Object.keys(valeurs || {}).forEach(function (code) {
      ["N", "N1"].forEach(function (col) {
        var v = valeurs[code] && valeurs[code][col];
        if (v !== null && v !== undefined && !Number.isInteger(v)) tousEntiers = false;
      });
    });
    var decimals = facteur === 1 ? (tousEntiers ? "0" : "2") : (facteur === 1000 ? "-3" : "-6");

    (model.lignes || []).forEach(function (ligne) {
      var code = ligne.concept;
      var v = valeurs && valeurs[code];
      if (!v) return;
      var element = code.split("@")[0];
      ["N", "N1"].forEach(function (col) {
        var valeur = v[col];
        if (valeur === null || valeur === undefined || valeur === "") return;
        var contexteRef;
        if (ligne.contexte === "instant_debut") contexteRef = col === "N" ? "I_N_debut" : "I_N1_debut";
        else if (ligne.contexte === "instant_fin") contexteRef = col === "N" ? "I_N" : "I_N1";
        else if (model.periode === "duration") contexteRef = col === "N" ? "D_N" : "D_N1";
        else contexteRef = col === "N" ? "I_N" : "I_N1";
        var nom = pfx + ":" + element;
        x.push('  <' + nom + ' contextRef="' + contexteRef + '" unitRef="U_' + devise +
          '" decimals="' + decimals + '">' + plainDecimal(round2(valeur * facteur)) + '</' + nom + '>');
      });
    });

    x.push("</xbrli:xbrl>");
    return x.join("\n") + "\n";
  }

  function buildReport(model, entite, validation, nbFaits) {
    var e = validation.erreurs || [], a = validation.avertissements || [];
    var ligne = [];
    ligne.push("RAPPORT DE VALIDATION XBRL");
    ligne.push("=========================");
    ligne.push("");
    ligne.push("Modèle : " + (model.titre || model.id));
    ligne.push("Entité : " + (entite.nom || "non renseignée"));
    ligne.push("Identifiant : " + (entite.id || "non renseigné"));
    ligne.push("Devise : " + (entite.devise || "non renseignée") + " · Unité : " + (entite.unite || "non renseignée"));
    ligne.push("Période : " + (entite.debut ? entite.debut + " au " : "clôture au ") + (entite.fin || "date non renseignée"));
    ligne.push("");
    ligne.push("Erreurs : " + e.length);
    e.forEach(function (err, i) {
      ligne.push("  ✖ " + (i + 1) + ". " + err.message + (err.cellule ? " [" + err.cellule + "]" : ""));
    });
    ligne.push("Avertissements : " + a.length);
    a.forEach(function (w, i) {
      ligne.push("  ⚠ " + (i + 1) + ". " + w.message + (w.cellule ? " [" + w.cellule + "]" : ""));
    });
    ligne.push("Faits XBRL générés : " + (nbFaits || 0));
    ligne.push("");
    ligne.push("Instance XBRL sur la taxonomie IFRS (états primaires simplifiés). Ce n'est pas un dépôt réglementaire :");
    ligne.push("pas de taxonomies EBA/COREP/FINREP, pas d'envoi à ONEGATE.");
    return ligne.join("\n") + "\n";
  }

  return {
    parseWorkbook: parseWorkbook,
    validate: validate,
    buildInstance: buildInstance,
    buildReport: buildReport,
    leiValide: leiValide,
    dateInfo: dateInfo
  };
});
