/* Généré par build_site.py à partir de catalog.json — ne pas modifier à la main. */
window.CATALOG = {
  "taxonomie": {
    "nom": "IFRS Accounting Taxonomy 2025",
    "date": "2025-03-27",
    "prefixe": "ifrs-full",
    "namespace": "https://xbrl.ifrs.org/taxonomy/2025-03-27/ifrs-full",
    "schemaRef": "https://xbrl.ifrs.org/taxonomy/2025-03-27/full_ifrs/full_ifrs-cor_2025-03-27.xsd"
  },
  "modeles": [
    {
      "id": "bilan",
      "titre": "Bilan (état de la situation financière)",
      "court": "Actifs, capitaux propres et passifs, avec les totaux et l'équilibre actif = passif.",
      "periode": "instant",
      "lignes": [
        {
          "concept": "PropertyPlantAndEquipment",
          "fr": "Immobilisations corporelles",
          "type": "saisie"
        },
        {
          "concept": "IntangibleAssetsOtherThanGoodwill",
          "fr": "Immobilisations incorporelles hors goodwill",
          "type": "saisie"
        },
        {
          "concept": "Goodwill",
          "fr": "Goodwill",
          "type": "saisie"
        },
        {
          "concept": "InvestmentProperty",
          "fr": "Immeubles de placement",
          "type": "saisie"
        },
        {
          "concept": "OtherNoncurrentFinancialAssets",
          "fr": "Autres actifs financiers non courants",
          "type": "saisie"
        },
        {
          "concept": "DeferredTaxAssets",
          "fr": "Actifs d'impôts différés",
          "type": "saisie"
        },
        {
          "concept": "OtherNoncurrentAssets",
          "fr": "Autres actifs non courants",
          "type": "saisie"
        },
        {
          "concept": "NoncurrentAssets",
          "fr": "Total des actifs non courants",
          "type": "total",
          "somme": [
            "PropertyPlantAndEquipment",
            "IntangibleAssetsOtherThanGoodwill",
            "Goodwill",
            "InvestmentProperty",
            "OtherNoncurrentFinancialAssets",
            "DeferredTaxAssets",
            "OtherNoncurrentAssets"
          ]
        },
        {
          "concept": "Inventories",
          "fr": "Stocks",
          "type": "saisie"
        },
        {
          "concept": "TradeAndOtherCurrentReceivables",
          "fr": "Clients et autres créances courantes",
          "type": "saisie"
        },
        {
          "concept": "CurrentTaxAssetsCurrent",
          "fr": "Actifs d'impôts courants",
          "type": "saisie"
        },
        {
          "concept": "OtherCurrentFinancialAssets",
          "fr": "Autres actifs financiers courants",
          "type": "saisie"
        },
        {
          "concept": "OtherCurrentAssets",
          "fr": "Autres actifs courants",
          "type": "saisie"
        },
        {
          "concept": "CashAndCashEquivalents",
          "fr": "Trésorerie et équivalents de trésorerie",
          "type": "saisie"
        },
        {
          "concept": "CurrentAssets",
          "fr": "Total des actifs courants",
          "type": "total",
          "somme": [
            "Inventories",
            "TradeAndOtherCurrentReceivables",
            "CurrentTaxAssetsCurrent",
            "OtherCurrentFinancialAssets",
            "OtherCurrentAssets",
            "CashAndCashEquivalents"
          ]
        },
        {
          "concept": "Assets",
          "fr": "TOTAL DE L'ACTIF",
          "type": "total",
          "somme": [
            "NoncurrentAssets",
            "CurrentAssets"
          ]
        },
        {
          "concept": "IssuedCapital",
          "fr": "Capital émis",
          "type": "saisie"
        },
        {
          "concept": "SharePremium",
          "fr": "Primes d'émission",
          "type": "saisie"
        },
        {
          "concept": "RetainedEarnings",
          "fr": "Résultats non distribués",
          "type": "saisie"
        },
        {
          "concept": "OtherReserves",
          "fr": "Autres réserves",
          "type": "saisie"
        },
        {
          "concept": "EquityAttributableToOwnersOfParent",
          "fr": "Capitaux propres part du groupe",
          "type": "total",
          "somme": [
            "IssuedCapital",
            "SharePremium",
            "RetainedEarnings",
            "OtherReserves"
          ]
        },
        {
          "concept": "NoncontrollingInterests",
          "fr": "Participations ne donnant pas le contrôle",
          "type": "saisie"
        },
        {
          "concept": "Equity",
          "fr": "Total des capitaux propres",
          "type": "total",
          "somme": [
            "EquityAttributableToOwnersOfParent",
            "NoncontrollingInterests"
          ]
        },
        {
          "concept": "LongtermBorrowings",
          "fr": "Emprunts à long terme",
          "type": "saisie"
        },
        {
          "concept": "NoncurrentLeaseLiabilities",
          "fr": "Dettes locatives non courantes",
          "type": "saisie"
        },
        {
          "concept": "NoncurrentProvisions",
          "fr": "Provisions non courantes",
          "type": "saisie"
        },
        {
          "concept": "DeferredTaxLiabilities",
          "fr": "Passifs d'impôts différés",
          "type": "saisie"
        },
        {
          "concept": "OtherNoncurrentFinancialLiabilities",
          "fr": "Autres passifs financiers non courants",
          "type": "saisie"
        },
        {
          "concept": "NoncurrentLiabilities",
          "fr": "Total des passifs non courants",
          "type": "total",
          "somme": [
            "LongtermBorrowings",
            "NoncurrentLeaseLiabilities",
            "NoncurrentProvisions",
            "DeferredTaxLiabilities",
            "OtherNoncurrentFinancialLiabilities"
          ]
        },
        {
          "concept": "CurrentBorrowingsAndCurrentPortionOfNoncurrentBorrowings",
          "fr": "Emprunts à court terme et part courante des emprunts",
          "type": "saisie"
        },
        {
          "concept": "CurrentLeaseLiabilities",
          "fr": "Dettes locatives courantes",
          "type": "saisie"
        },
        {
          "concept": "TradeAndOtherCurrentPayables",
          "fr": "Fournisseurs et autres dettes courantes",
          "type": "saisie"
        },
        {
          "concept": "CurrentTaxLiabilitiesCurrent",
          "fr": "Passifs d'impôts courants",
          "type": "saisie"
        },
        {
          "concept": "CurrentProvisions",
          "fr": "Provisions courantes",
          "type": "saisie"
        },
        {
          "concept": "OtherCurrentFinancialLiabilities",
          "fr": "Autres passifs financiers courants",
          "type": "saisie"
        },
        {
          "concept": "CurrentLiabilities",
          "fr": "Total des passifs courants",
          "type": "total",
          "somme": [
            "CurrentBorrowingsAndCurrentPortionOfNoncurrentBorrowings",
            "CurrentLeaseLiabilities",
            "TradeAndOtherCurrentPayables",
            "CurrentTaxLiabilitiesCurrent",
            "CurrentProvisions",
            "OtherCurrentFinancialLiabilities"
          ]
        },
        {
          "concept": "Liabilities",
          "fr": "Total des passifs",
          "type": "total",
          "somme": [
            "NoncurrentLiabilities",
            "CurrentLiabilities"
          ]
        },
        {
          "concept": "EquityAndLiabilities",
          "fr": "TOTAL DES CAPITAUX PROPRES ET DES PASSIFS",
          "type": "total",
          "somme": [
            "Equity",
            "Liabilities"
          ]
        }
      ],
      "controles": [
        {
          "id": "equilibre",
          "libelle": "Total de l'actif = total des capitaux propres et passifs",
          "egal": [
            "Assets",
            "EquityAndLiabilities"
          ]
        }
      ]
    },
    {
      "id": "resultat",
      "titre": "Compte de résultat (classement par fonction)",
      "court": "Chiffre d'affaires jusqu'au résultat net, avec la répartition entre le groupe et les minoritaires.",
      "periode": "duration",
      "note_signe": "Les charges se saisissent en nombres positifs.",
      "lignes": [
        {
          "concept": "Revenue",
          "fr": "Chiffre d'affaires",
          "type": "saisie"
        },
        {
          "concept": "CostOfSales",
          "fr": "Coût des ventes (charge, en positif)",
          "type": "saisie"
        },
        {
          "concept": "GrossProfit",
          "fr": "Marge brute",
          "type": "total",
          "somme": [
            "Revenue",
            "-CostOfSales"
          ]
        },
        {
          "concept": "OtherIncome",
          "fr": "Autres produits",
          "type": "saisie"
        },
        {
          "concept": "DistributionCosts",
          "fr": "Frais de distribution (charge, en positif)",
          "type": "saisie"
        },
        {
          "concept": "AdministrativeExpense",
          "fr": "Frais administratifs (charge, en positif)",
          "type": "saisie"
        },
        {
          "concept": "OtherExpenseByFunction",
          "fr": "Autres charges (charge, en positif)",
          "type": "saisie"
        },
        {
          "concept": "ProfitLossFromOperatingActivities",
          "fr": "Résultat opérationnel",
          "type": "total",
          "somme": [
            "GrossProfit",
            "OtherIncome",
            "-DistributionCosts",
            "-AdministrativeExpense",
            "-OtherExpenseByFunction"
          ]
        },
        {
          "concept": "FinanceIncome",
          "fr": "Produits financiers",
          "type": "saisie"
        },
        {
          "concept": "FinanceCosts",
          "fr": "Charges financières (charge, en positif)",
          "type": "saisie"
        },
        {
          "concept": "ProfitLossBeforeTax",
          "fr": "Résultat avant impôt",
          "type": "total",
          "somme": [
            "ProfitLossFromOperatingActivities",
            "FinanceIncome",
            "-FinanceCosts"
          ]
        },
        {
          "concept": "IncomeTaxExpenseContinuingOperations",
          "fr": "Charge d'impôt (en positif)",
          "type": "saisie"
        },
        {
          "concept": "ProfitLoss",
          "fr": "RÉSULTAT NET",
          "type": "total",
          "somme": [
            "ProfitLossBeforeTax",
            "-IncomeTaxExpenseContinuingOperations"
          ]
        },
        {
          "concept": "ProfitLossAttributableToOwnersOfParent",
          "fr": "dont part du groupe",
          "type": "saisie"
        },
        {
          "concept": "ProfitLossAttributableToNoncontrollingInterests",
          "fr": "dont participations ne donnant pas le contrôle",
          "type": "saisie"
        }
      ],
      "controles": [
        {
          "id": "repartition",
          "libelle": "Part du groupe + minoritaires = résultat net",
          "egal_somme": [
            "ProfitLoss",
            [
              "ProfitLossAttributableToOwnersOfParent",
              "ProfitLossAttributableToNoncontrollingInterests"
            ]
          ],
          "si_present": true
        }
      ]
    },
    {
      "id": "flux",
      "titre": "Tableau des flux de trésorerie (simplifié)",
      "court": "Flux opérationnels, d'investissement et de financement, puis rapprochement de la trésorerie d'ouverture et de clôture.",
      "periode": "duration",
      "note_signe": "Un flux sortant se saisit en négatif.",
      "lignes": [
        {
          "concept": "CashFlowsFromUsedInOperatingActivities",
          "fr": "Flux de trésorerie liés aux activités opérationnelles",
          "type": "saisie"
        },
        {
          "concept": "CashFlowsFromUsedInInvestingActivities",
          "fr": "Flux de trésorerie liés aux activités d'investissement",
          "type": "saisie"
        },
        {
          "concept": "CashFlowsFromUsedInFinancingActivities",
          "fr": "Flux de trésorerie liés aux activités de financement",
          "type": "saisie"
        },
        {
          "concept": "IncreaseDecreaseInCashAndCashEquivalentsBeforeEffectOfExchangeRateChanges",
          "fr": "Variation de trésorerie avant effet des taux de change",
          "type": "total",
          "somme": [
            "CashFlowsFromUsedInOperatingActivities",
            "CashFlowsFromUsedInInvestingActivities",
            "CashFlowsFromUsedInFinancingActivities"
          ]
        },
        {
          "concept": "EffectOfExchangeRateChangesOnCashAndCashEquivalents",
          "fr": "Effet des variations de change",
          "type": "saisie"
        },
        {
          "concept": "IncreaseDecreaseInCashAndCashEquivalents",
          "fr": "VARIATION NETTE DE TRÉSORERIE",
          "type": "total",
          "somme": [
            "IncreaseDecreaseInCashAndCashEquivalentsBeforeEffectOfExchangeRateChanges",
            "EffectOfExchangeRateChangesOnCashAndCashEquivalents"
          ]
        },
        {
          "concept": "CashAndCashEquivalents@debut",
          "fr": "Trésorerie à l'ouverture",
          "type": "saisie",
          "contexte": "instant_debut"
        },
        {
          "concept": "CashAndCashEquivalents@fin",
          "fr": "Trésorerie à la clôture",
          "type": "saisie",
          "contexte": "instant_fin"
        }
      ],
      "controles": [
        {
          "id": "rapprochement",
          "libelle": "Ouverture + variation nette = clôture",
          "egal_somme": [
            "CashAndCashEquivalents@fin",
            [
              "CashAndCashEquivalents@debut",
              "IncreaseDecreaseInCashAndCashEquivalents"
            ]
          ]
        }
      ]
    }
  ]
};
