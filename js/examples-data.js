/* Generated from examples/*.json; see scripts/update-examples.js. */
const EXAMPLE_QUESTIONNAIRES = {
  "accountant.en.json": {
    "meta": {
      "title": "Accountant interview",
      "subtitle": "Structured interview covering practical scenarios and professional judgment.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Insufficient",
        "1": "Partial",
        "2": "Satisfactory"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Satisfactory"
        },
        {
          "min": 50,
          "label": "Needs further discussion"
        },
        {
          "min": 0,
          "label": "Insufficient"
        }
      ]
    },
    "sections": [
      {
        "id": "accounting",
        "title": "Accounting principles",
        "description": "",
        "questions": [
          {
            "id": "reconcile",
            "label": "Reconciliation",
            "text": "How would you investigate a difference in a bank reconciliation?",
            "expectedAnswer": [
              "Compare transactions and dates",
              "Investigate missing or duplicate entries",
              "Document and correct validated differences"
            ]
          },
          {
            "id": "accrual",
            "label": "Accruals",
            "text": "A service was received before year end but the invoice arrives later. How would you approach the close?",
            "expectedAnswer": [
              "Identify the period receiving the service",
              "Estimate and record the appropriate accrual",
              "Reconcile against the invoice when received"
            ]
          }
        ]
      },
      {
        "id": "controls",
        "title": "Controls",
        "description": "",
        "questions": [
          {
            "id": "invoice",
            "label": "Invoice review",
            "text": "What would you verify before processing a supplier invoice?",
            "expectedAnswer": [
              "Check supplier and invoice details",
              "Match supporting documents and approval",
              "Check for duplicates and coding"
            ]
          },
          {
            "id": "discrepancy",
            "label": "Discrepancy",
            "text": "You notice an unusual entry just before closing. What do you do?",
            "expectedAnswer": [
              "Review the evidence and authorization",
              "Discuss the entry with its owner",
              "Document the outcome and correction if needed"
            ]
          }
        ]
      },
      {
        "id": "communication",
        "title": "Communication",
        "description": "",
        "questions": [
          {
            "id": "deadline",
            "label": "Competing deadlines",
            "text": "How do you manage several urgent requests during month end?",
            "expectedAnswer": [
              "Assess deadlines and impact",
              "Agree priorities with relevant colleagues",
              "Communicate risks early"
            ]
          },
          {
            "id": "explain",
            "label": "Explaining a variance",
            "text": "How would you explain a budget variance to a non-finance manager?",
            "expectedAnswer": [
              "Describe the variance in plain language",
              "Explain main drivers and uncertainty",
              "Discuss implications and next steps"
            ]
          }
        ]
      }
    ]
  },
  "accountant.fr.json": {
    "meta": {
      "title": "Entretien comptable",
      "subtitle": "Entretien structuré autour de situations pratiques et du jugement professionnel.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Insuffisant",
        "1": "Partiel",
        "2": "Satisfaisant"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Satisfaisant"
        },
        {
          "min": 50,
          "label": "À approfondir"
        },
        {
          "min": 0,
          "label": "Insuffisant"
        }
      ]
    },
    "sections": [
      {
        "id": "accounting",
        "title": "Principes comptables",
        "description": "",
        "questions": [
          {
            "id": "reconcile",
            "label": "Rapprochement",
            "text": "Comment analyserais-tu un écart lors d’un rapprochement bancaire ?",
            "expectedAnswer": [
              "Comparer les opérations et les dates",
              "Rechercher les écritures manquantes ou en double",
              "Documenter et corriger les écarts validés"
            ]
          },
          {
            "id": "accrual",
            "label": "Rattachement des charges",
            "text": "Une prestation est reçue avant la clôture mais la facture arrive après. Comment abordes-tu la clôture ?",
            "expectedAnswer": [
              "Identifier la période concernée par la prestation",
              "Estimer et comptabiliser la charge à payer adaptée",
              "Rapprocher l’écriture de la facture reçue"
            ]
          }
        ]
      },
      {
        "id": "controls",
        "title": "Contrôles",
        "description": "",
        "questions": [
          {
            "id": "invoice",
            "label": "Contrôle des factures",
            "text": "Que vérifierais-tu avant de traiter une facture fournisseur ?",
            "expectedAnswer": [
              "Contrôler le fournisseur et les informations de facturation",
              "Rapprocher les justificatifs et la validation",
              "Rechercher les doublons et vérifier l’imputation"
            ]
          },
          {
            "id": "discrepancy",
            "label": "Anomalie",
            "text": "Tu remarques une écriture inhabituelle juste avant la clôture. Que fais-tu ?",
            "expectedAnswer": [
              "Examiner les justificatifs et la validation",
              "Échanger avec la personne responsable",
              "Documenter la conclusion et toute correction"
            ]
          }
        ]
      },
      {
        "id": "communication",
        "title": "Communication",
        "description": "",
        "questions": [
          {
            "id": "deadline",
            "label": "Échéances concurrentes",
            "text": "Comment gères-tu plusieurs demandes urgentes en clôture mensuelle ?",
            "expectedAnswer": [
              "Évaluer les délais et leurs conséquences",
              "Convenir des priorités avec les collègues concernés",
              "Communiquer les risques suffisamment tôt"
            ]
          },
          {
            "id": "explain",
            "label": "Explication d’un écart",
            "text": "Comment expliquerais-tu un écart budgétaire à une personne non spécialiste de la finance ?",
            "expectedAnswer": [
              "Présenter l’écart simplement",
              "Expliquer les causes principales et les incertitudes",
              "Discuter des conséquences et prochaines étapes"
            ]
          }
        ]
      }
    ]
  },
  "customer-service.en.json": {
    "meta": {
      "title": "Customer Service Mini Assessment",
      "subtitle": "Short evaluation focused on communication, problem-solving, professionalism, and customer interaction",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Incorrect",
        "1": "Partial",
        "2": "Correct"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Good"
        },
        {
          "min": 50,
          "label": "Average / needs improvement"
        },
        {
          "min": 0,
          "label": "Insufficient"
        }
      ]
    },
    "sections": [
      {
        "id": "communication",
        "title": "Communication",
        "description": "Clarity, listening skills, and customer interaction",
        "questions": [
          {
            "id": "q1",
            "label": "Q1 - Active Listening",
            "text": "Why is active listening important when speaking with a customer?",
            "expectedAnswer": [
              "Understand the customer clearly",
              "Avoid misunderstandings",
              "Build trust",
              "Respond appropriately"
            ]
          },
          {
            "id": "q2",
            "label": "Q2 - Clear Communication",
            "text": "How would you explain a problem to a customer in a simple and professional way?",
            "expectedAnswer": [
              "Use clear language",
              "Avoid jargon",
              "Be polite",
              "Explain the next steps"
            ]
          }
        ]
      },
      {
        "id": "problem-solving",
        "title": "Problem Solving",
        "description": "Handling issues and finding solutions",
        "questions": [
          {
            "id": "q3",
            "label": "Q3 - Handling Complaints",
            "text": "What should you do first when a customer is unhappy or complaining?",
            "expectedAnswer": [
              "Stay calm",
              "Listen carefully",
              "Acknowledge the issue",
              "Look for a solution"
            ]
          },
          {
            "id": "q4",
            "label": "Q4 - Finding a Solution",
            "text": "What makes a good solution to a customer problem?",
            "expectedAnswer": [
              "It addresses the issue",
              "It is realistic",
              "It is explained clearly",
              "It is delivered in a timely way"
            ]
          }
        ]
      },
      {
        "id": "professionalism",
        "title": "Professionalism",
        "description": "Attitude, behavior, and responsibility",
        "questions": [
          {
            "id": "q5",
            "label": "Q5 - Professional Attitude",
            "text": "What does professionalism mean in a customer-facing role?",
            "expectedAnswer": [
              "Respectful attitude",
              "Punctuality",
              "Polite communication",
              "Responsibility"
            ]
          },
          {
            "id": "q6",
            "label": "Q6 - Managing Pressure",
            "text": "How would you stay professional during a stressful situation at work?",
            "expectedAnswer": [
              "Stay calm",
              "Prioritize tasks",
              "Communicate clearly",
              "Focus on solutions"
            ]
          }
        ]
      }
    ]
  },
  "customer-service.fr.json": {
    "meta": {
      "title": "Évaluation rapide en service client",
      "subtitle": "Évaluation courte de la communication, de la résolution de problèmes, du professionnalisme et de la relation client",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Incorrect",
        "1": "Partiel",
        "2": "Correct"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Bon"
        },
        {
          "min": 50,
          "label": "Moyen / à approfondir"
        },
        {
          "min": 0,
          "label": "Insuffisant"
        }
      ]
    },
    "sections": [
      {
        "id": "communication",
        "title": "Communication",
        "description": "Clarté, écoute et échanges avec les clients",
        "questions": [
          {
            "id": "q1",
            "label": "Q1 - Écoute active",
            "text": "Pourquoi l’écoute active est-elle importante lors d’un échange avec un client ?",
            "expectedAnswer": [
              "Bien comprendre le client",
              "Éviter les malentendus",
              "Instaurer la confiance",
              "Répondre de façon adaptée"
            ]
          },
          {
            "id": "q2",
            "label": "Q2 - Communication claire",
            "text": "Comment expliquerais-tu un problème à un client de manière simple et professionnelle ?",
            "expectedAnswer": [
              "Employer des mots clairs",
              "Éviter le jargon",
              "Rester courtois",
              "Expliquer les prochaines étapes"
            ]
          }
        ]
      },
      {
        "id": "problem-solving",
        "title": "Résolution de problèmes",
        "description": "Prise en charge des problèmes et recherche de solutions",
        "questions": [
          {
            "id": "q3",
            "label": "Q3 - Gestion des réclamations",
            "text": "Que fais-tu en premier face à un client mécontent ou qui exprime une réclamation ?",
            "expectedAnswer": [
              "Rester calme",
              "Écouter attentivement",
              "Reconnaître le problème",
              "Chercher une solution"
            ]
          },
          {
            "id": "q4",
            "label": "Q4 - Recherche d’une solution",
            "text": "Qu’est-ce qu’une bonne solution au problème d’un client ?",
            "expectedAnswer": [
              "Répondre au problème rencontré",
              "Proposer une solution réaliste",
              "L’expliquer clairement",
              "La mettre en œuvre dans un délai adapté"
            ]
          }
        ]
      },
      {
        "id": "professionalism",
        "title": "Professionnalisme",
        "description": "Attitude, comportement et sens des responsabilités",
        "questions": [
          {
            "id": "q5",
            "label": "Q5 - Attitude professionnelle",
            "text": "Que signifie le professionnalisme dans un poste en contact avec la clientèle ?",
            "expectedAnswer": [
              "Adopter une attitude respectueuse",
              "Être ponctuel",
              "Communiquer avec courtoisie",
              "Assumer ses responsabilités"
            ]
          },
          {
            "id": "q6",
            "label": "Q6 - Gestion de la pression",
            "text": "Comment restes-tu professionnel dans une situation de travail stressante ?",
            "expectedAnswer": [
              "Garder son calme",
              "Prioriser les tâches",
              "Communiquer clairement",
              "Se concentrer sur les solutions"
            ]
          }
        ]
      }
    ]
  },
  "data-analyst.en.json": {
    "meta": {
      "title": "Data Analyst interview",
      "subtitle": "Structured interview covering practical scenarios and professional judgment.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Insufficient",
        "1": "Partial",
        "2": "Satisfactory"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Satisfactory"
        },
        {
          "min": 50,
          "label": "Needs further discussion"
        },
        {
          "min": 0,
          "label": "Insufficient"
        }
      ]
    },
    "sections": [
      {
        "id": "analysis",
        "title": "Analysis",
        "description": "",
        "questions": [
          {
            "id": "metrics",
            "label": "Choosing metrics",
            "text": "How would you measure whether a new onboarding flow is successful?",
            "expectedAnswer": [
              "Define the goal and a baseline",
              "Choose adoption and completion metrics",
              "Segment results and identify possible confounders"
            ]
          },
          {
            "id": "quality",
            "label": "Data quality",
            "text": "A dashboard suddenly shows twice as many customers. How would you investigate?",
            "expectedAnswer": [
              "Check source and refresh changes",
              "Look for duplicate rows or join multiplication",
              "Compare counts at each transformation"
            ]
          }
        ]
      },
      {
        "id": "statistics",
        "title": "Statistical reasoning",
        "description": "",
        "questions": [
          {
            "id": "experiment",
            "label": "Experiment design",
            "text": "How would you assess the effect of a change to a checkout page?",
            "expectedAnswer": [
              "Define a primary outcome and comparison groups",
              "Consider sample size and test duration",
              "Check randomization and interpret uncertainty"
            ]
          },
          {
            "id": "bias",
            "label": "Sampling bias",
            "text": "What would you check before drawing conclusions from an optional customer survey?",
            "expectedAnswer": [
              "Assess response rate and representation",
              "Compare respondents with the target population",
              "Explain limitations"
            ]
          }
        ]
      },
      {
        "id": "communication",
        "title": "Communication",
        "description": "",
        "questions": [
          {
            "id": "recommendation",
            "label": "Presenting findings",
            "text": "How would you present an analysis with an uncertain result to a product manager?",
            "expectedAnswer": [
              "State the question and result",
              "Explain uncertainty and limitations",
              "Offer a proportionate next step"
            ]
          },
          {
            "id": "request",
            "label": "Clarifying a request",
            "text": "A stakeholder asks for all available data. How would you clarify the request?",
            "expectedAnswer": [
              "Ask about the decision and audience",
              "Agree on scope and definitions",
              "Propose a useful deliverable"
            ]
          }
        ]
      }
    ]
  },
  "data-analyst.fr.json": {
    "meta": {
      "title": "Entretien analyste de données",
      "subtitle": "Entretien structuré autour de situations pratiques et du jugement professionnel.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Insuffisant",
        "1": "Partiel",
        "2": "Satisfaisant"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Satisfaisant"
        },
        {
          "min": 50,
          "label": "À approfondir"
        },
        {
          "min": 0,
          "label": "Insuffisant"
        }
      ]
    },
    "sections": [
      {
        "id": "analysis",
        "title": "Analyse",
        "description": "",
        "questions": [
          {
            "id": "metrics",
            "label": "Choix des indicateurs",
            "text": "Comment mesurerais-tu la réussite d’un nouveau parcours d’intégration ?",
            "expectedAnswer": [
              "Définir l’objectif et une référence",
              "Choisir des indicateurs d’adoption et de finalisation",
              "Segmenter les résultats et identifier les facteurs de confusion"
            ]
          },
          {
            "id": "quality",
            "label": "Qualité des données",
            "text": "Un tableau de bord affiche soudain deux fois plus de clients. Comment enquêterais-tu ?",
            "expectedAnswer": [
              "Vérifier les sources et les changements de rafraîchissement",
              "Chercher des doublons ou une multiplication lors des jointures",
              "Comparer les volumes à chaque transformation"
            ]
          }
        ]
      },
      {
        "id": "statistics",
        "title": "Raisonnement statistique",
        "description": "",
        "questions": [
          {
            "id": "experiment",
            "label": "Conception d’une expérience",
            "text": "Comment évaluerais-tu l’effet d’une modification de page de paiement ?",
            "expectedAnswer": [
              "Définir un résultat principal et des groupes de comparaison",
              "Estimer la taille d’échantillon et la durée",
              "Vérifier la répartition aléatoire et interpréter l’incertitude"
            ]
          },
          {
            "id": "bias",
            "label": "Biais d’échantillonnage",
            "text": "Que vérifierais-tu avant de conclure à partir d’une enquête client facultative ?",
            "expectedAnswer": [
              "Évaluer le taux de réponse et la représentativité",
              "Comparer les répondants à la population cible",
              "Expliquer les limites"
            ]
          }
        ]
      },
      {
        "id": "communication",
        "title": "Communication",
        "description": "",
        "questions": [
          {
            "id": "recommendation",
            "label": "Présentation des résultats",
            "text": "Comment présenterais-tu une analyse au résultat incertain à une personne responsable produit ?",
            "expectedAnswer": [
              "Rappeler la question et le résultat",
              "Expliquer l’incertitude et les limites",
              "Proposer une prochaine étape proportionnée"
            ]
          },
          {
            "id": "request",
            "label": "Clarification d’une demande",
            "text": "Une partie prenante demande toutes les données disponibles. Comment clarifierais-tu sa demande ?",
            "expectedAnswer": [
              "Demander quelle décision doit être prise et par qui",
              "Convenir du périmètre et des définitions",
              "Proposer un livrable adapté"
            ]
          }
        ]
      }
    ]
  },
  "devops-sre.en.json": {
    "meta": {
      "title": "DevOps / SRE Engineer Interview",
      "subtitle": "An assessment tailored to the candidate's technical skills and experience with the tools.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Incorrect",
        "1": "Partial",
        "2": "Correct"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Good"
        },
        {
          "min": 50,
          "label": "Average / needs further discussion"
        },
        {
          "min": 0,
          "label": "Insufficient"
        }
      ]
    },
    "sections": [
      {
        "id": "linux",
        "title": "Linux / Systems",
        "description": "Unix and Linux administration, troubleshooting, hardening, and operations",
        "questions": [
          {
            "id": "q1",
            "label": "Q1 - Linux troubleshooting",
            "text": "What would you check first when a production Linux server is slow?",
            "expectedAnswer": [
              "CPU, memory, swap, disk, and network",
              "System diagnostic tools",
              "Log analysis",
              "A methodical approach"
            ]
          },
          {
            "id": "q2",
            "label": "Q2 - Load average",
            "text": "How do load average, CPU utilization, and I/O wait differ?",
            "expectedAnswer": [
              "Load average reflects runnable tasks and tasks in uninterruptible sleep",
              "CPU utilization is the share of CPU time in use",
              "I/O wait is CPU time spent idle while I/O is outstanding",
              "Interpret each metric in context"
            ]
          },
          {
            "id": "q3",
            "label": "Q3 - Linux memory",
            "text": "How would you investigate a memory issue on a Linux server?",
            "expectedAnswer": [
              "free, vmstat, top or htop",
              "RAM, cache, buffers, and swap",
              "Whether the out-of-memory killer ran",
              "How the issue relates to the process involved"
            ]
          },
          {
            "id": "q4",
            "label": "Q4 - Disk and filesystem",
            "text": "What would you check when a server reports disk errors or runs out of space?",
            "expectedAnswer": [
              "df, du, dmesg, and logs",
              "Disk capacity and inode usage",
              "Filesystem or hardware errors",
              "Cleanup and remediation"
            ]
          },
          {
            "id": "q5",
            "label": "Q5 - Linux hardening",
            "text": "What basic safeguards would you apply to an internet-facing Linux server in production?",
            "expectedAnswer": [
              "Keep the system patched",
              "Harden SSH",
              "Disable unnecessary services",
              "Use firewall rules, logging, and least privilege"
            ]
          },
          {
            "id": "q6",
            "label": "Q6 - Tier 2 and Tier 3 support",
            "text": "How would you handle a complex incident in a Tier 2 or Tier 3 support role?",
            "expectedAnswer": [
              "Assess the incident and its impact",
              "Collect logs and metrics",
              "Diagnose the issue and identify a workaround",
              "Escalate and communicate"
            ]
          }
        ]
      },
      {
        "id": "containers",
        "title": "Containers / Orchestration",
        "description": "Docker, Docker Swarm, Kubernetes, and platform operations",
        "questions": [
          {
            "id": "q7",
            "label": "Q7 - Docker",
            "text": "What role does Docker play in a modern platform?",
            "expectedAnswer": [
              "Packages applications into containers",
              "Improves portability",
              "Provides isolation",
              "Supports deployment"
            ]
          },
          {
            "id": "q8",
            "label": "Q8 - Docker, Swarm, and Kubernetes",
            "text": "How do Docker, Docker Swarm, and Kubernetes differ?",
            "expectedAnswer": [
              "Docker runs and packages containers",
              "Swarm provides straightforward orchestration",
              "Kubernetes provides more advanced orchestration",
              "Choose based on requirements and complexity"
            ]
          },
          {
            "id": "q9",
            "label": "Q9 - Container incidents",
            "text": "What problems commonly occur on a production Docker platform?",
            "expectedAnswer": [
              "Container crashes",
              "Insufficient resources",
              "Networking issues",
              "Faulty configuration or image"
            ]
          },
          {
            "id": "q10",
            "label": "Q10 - Kubernetes objects",
            "text": "Which Kubernetes objects do you use most often, and what are they for?",
            "expectedAnswer": [
              "Pod",
              "Deployment",
              "Service",
              "ConfigMap, Secret, Ingress, and Namespace"
            ]
          },
          {
            "id": "q11",
            "label": "Q11 - Pod failures",
            "text": "A pod fails to start or gets stuck in CrashLoopBackOff. How would you investigate?",
            "expectedAnswer": [
              "Inspect the pod description and logs",
              "Review Kubernetes events",
              "Check configuration, image, secrets, and probes",
              "Check available resources and scheduling"
            ]
          },
          {
            "id": "q12",
            "label": "Q12 - RBAC",
            "text": "What is RBAC used for in Kubernetes?",
            "expectedAnswer": [
              "Manage permissions",
              "Apply least privilege",
              "Separate access between roles",
              "Protect the cluster"
            ]
          },
          {
            "id": "q13",
            "label": "Q13 - Cluster operations",
            "text": "What would you check before upgrading a Kubernetes cluster?",
            "expectedAnswer": [
              "Version compatibility",
              "Backups and a rollback plan",
              "Cluster and workload health",
              "Scheduling the change"
            ]
          },
          {
            "id": "q14",
            "label": "Q14 - KaaS / CaaS",
            "text": "What operational challenges arise in a shared KaaS or CaaS offering?",
            "expectedAnswer": [
              "Tenant isolation",
              "Availability",
              "Security",
              "Standardization and support"
            ]
          }
        ]
      },
      {
        "id": "automation",
        "title": "Automation / Scripting",
        "description": "Ansible, Python, Bash, and operational automation",
        "questions": [
          {
            "id": "q15",
            "label": "Q15 - Ansible project structure",
            "text": "How would you organize an Ansible project?",
            "expectedAnswer": [
              "Playbooks",
              "Roles",
              "Inventory",
              "Environment-specific variables"
            ]
          },
          {
            "id": "q16",
            "label": "Q16 - Idempotence",
            "text": "Why is idempotence important when using Ansible?",
            "expectedAnswer": [
              "Consistent end state",
              "Fewer side effects",
              "Reliable automation",
              "Ability to rerun safely"
            ]
          },
          {
            "id": "q17",
            "label": "Q17 - Ansible use cases",
            "text": "Which infrastructure tasks would you automate with Ansible?",
            "expectedAnswer": [
              "Deployments",
              "System configuration",
              "Updates",
              "Recurring checks"
            ]
          },
          {
            "id": "q18",
            "label": "Q18 - Bash or Python",
            "text": "When would you use Bash, and when would you choose Python?",
            "expectedAnswer": [
              "Bash for straightforward shell tasks",
              "Python for more complex logic",
              "Consider maintainability",
              "Choose based on the context"
            ]
          },
          {
            "id": "q19",
            "label": "Q19 - Operations scripts",
            "text": "What should an operations script include to be reliable in production?",
            "expectedAnswer": [
              "Error handling",
              "Clear logs and output",
              "Configurable parameters",
              "Readable, robust code"
            ]
          },
          {
            "id": "q20",
            "label": "Q20 - Operations automation",
            "text": "Which routine operations tasks would you automate first?",
            "expectedAnswer": [
              "Health checks",
              "Deployments",
              "Data collection",
              "Reporting, cleanup, and simple remediation"
            ]
          }
        ]
      },
      {
        "id": "cicd",
        "title": "CI/CD / Git",
        "description": "Pipelines, Git, GitLab, and repeatable delivery processes",
        "questions": [
          {
            "id": "q21",
            "label": "Q21 - CI/CD pipeline",
            "text": "What are the essential components of a reliable CI/CD pipeline?",
            "expectedAnswer": [
              "Build and validation",
              "Tests",
              "Deployment",
              "Rollback and traceability"
            ]
          },
          {
            "id": "q22",
            "label": "Q22 - Safe deployment",
            "text": "How would you make a production deployment safer?",
            "expectedAnswer": [
              "Validate before releasing to production",
              "Use automated checks",
              "Prepare a rollback plan",
              "Manage the risk"
            ]
          },
          {
            "id": "q23",
            "label": "Q23 - Git workflow",
            "text": "How would you organize a Git workflow for infrastructure projects?",
            "expectedAnswer": [
              "A clear branching strategy",
              "Merge requests",
              "Code review",
              "A traceable history"
            ]
          },
          {
            "id": "q24",
            "label": "Q24 - GitLab",
            "text": "How do you use GitLab in containerization or automation projects?",
            "expectedAnswer": [
              "Repository management",
              "CI/CD",
              "Code review",
              "Project traceability"
            ]
          },
          {
            "id": "q25",
            "label": "Q25 - Secrets and configuration",
            "text": "How would you separate code, configuration, and secrets in a DevOps project?",
            "expectedAnswer": [
              "Keep them clearly separated",
              "Use dedicated variables or files",
              "Avoid hard-coded secrets",
              "Manage secrets securely"
            ]
          }
        ]
      },
      {
        "id": "monitoring",
        "title": "Monitoring / Observability",
        "description": "Grafana, infrastructure monitoring, and alerting",
        "questions": [
          {
            "id": "q26",
            "label": "Q26 - Grafana dashboards",
            "text": "Which Grafana dashboards would you build to monitor a container platform?",
            "expectedAnswer": [
              "CPU, RAM, disk, and network",
              "Node health",
              "Pod and container health",
              "Service availability"
            ]
          },
          {
            "id": "q27",
            "label": "Q27 - Alerting",
            "text": "How would you design useful alerts without generating too much noise?",
            "expectedAnswer": [
              "Choose meaningful thresholds",
              "Reduce false positives",
              "Set severity levels",
              "Make alerts actionable"
            ]
          },
          {
            "id": "q28",
            "label": "Q28 - Cluster monitoring",
            "text": "Which signals would tell you quickly that a Kubernetes cluster is degrading?",
            "expectedAnswer": [
              "Nodes in NotReady state",
              "Failing pods",
              "Increasing latency or resource saturation",
              "Capacity or availability alerts"
            ]
          },
          {
            "id": "q29",
            "label": "Q29 - Reporting",
            "text": "What do you expect from a dashboard for an operations team?",
            "expectedAnswer": [
              "Readability",
              "Actionable indicators",
              "Overview with access to detail",
              "Support for troubleshooting"
            ]
          }
        ]
      },
      {
        "id": "production",
        "title": "Operations / Incidents / Reliability",
        "description": "Operations, incidents, maintenance, and customer support",
        "questions": [
          {
            "id": "q30",
            "label": "Q30 - Critical incident",
            "text": "What would you do first when a critical production alert fires?",
            "expectedAnswer": [
              "Assess the incident",
              "Measure its impact",
              "Gather evidence",
              "Stabilize the service and communicate"
            ]
          },
          {
            "id": "q31",
            "label": "Q31 - Prioritization",
            "text": "How would you prioritize a customer incident, a scheduled task, maintenance, and a new request?",
            "expectedAnswer": [
              "Business impact",
              "Urgency and SLA commitments",
              "Decide priorities with the team",
              "Communicate changes to the schedule"
            ]
          },
          {
            "id": "q32",
            "label": "Q32 - Production changes",
            "text": "How would you prepare a technical change in production to reduce risk?",
            "expectedAnswer": [
              "Pre-deployment checks",
              "A deployment plan",
              "A rollback plan",
              "Communication and follow-up"
            ]
          },
          {
            "id": "q33",
            "label": "Q33 - Postmortem",
            "text": "What should a useful incident postmortem include?",
            "expectedAnswer": [
              "Cause",
              "Impact",
              "Timeline",
              "Corrective actions"
            ]
          },
          {
            "id": "q34",
            "label": "Q34 - Customer support",
            "text": "How would you explain a technical incident to a customer or a non-technical team?",
            "expectedAnswer": [
              "Explain it clearly",
              "Use language suited to the audience",
              "Describe the impact",
              "Communicate the action plan"
            ]
          }
        ]
      },
      {
        "id": "delivery",
        "title": "Projects / Ways of Working / Proof of Concept",
        "description": "Agile practices, collaboration, and technical validation",
        "questions": [
          {
            "id": "q35",
            "label": "Q35 - Agile teamwork",
            "text": "How do you work in an Agile team that handles operations alongside project delivery?",
            "expectedAnswer": [
              "Prioritization",
              "Team coordination",
              "A visible backlog",
              "Balance incidents with project work"
            ]
          },
          {
            "id": "q36",
            "label": "Q36 - Kubernetes proof of concept",
            "text": "What would you validate in a Kubernetes proof of concept before making it production-ready?",
            "expectedAnswer": [
              "Feasibility",
              "Performance and stability",
              "Ease of operation",
              "Readiness for production"
            ]
          },
          {
            "id": "q37",
            "label": "Q37 - Raspberry Pi / lab environment",
            "text": "What are the benefits of using a lab environment or Raspberry Pis to validate an architecture?",
            "expectedAnswer": [
              "Low-cost prototyping",
              "Technical validation",
              "Learning and experimentation",
              "Understanding the limitations"
            ]
          },
          {
            "id": "q38",
            "label": "Q38 - DevOps and SRE",
            "text": "How do you distinguish a DevOps approach from an SRE approach?",
            "expectedAnswer": [
              "DevOps focuses on culture, collaboration, and automation",
              "SRE focuses on reliability, operations, and service objectives",
              "The approaches complement each other",
              "Both consider production"
            ]
          }
        ]
      }
    ]
  },
  "devops-sre.fr.json": {
    "meta": {
      "title": "Entretien Ingénieur DevOps / SRE",
      "subtitle": "Questionnaire d’évaluation adapté aux technologies et compétences du candidat",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Incorrect",
        "1": "Partiel",
        "2": "Correct"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "BON"
        },
        {
          "min": 50,
          "label": "Moyen / à creuser"
        },
        {
          "min": 0,
          "label": "Insuffisant"
        }
      ]
    },
    "sections": [
      {
        "id": "linux",
        "title": "Linux / Système",
        "description": "Administration Unix/Linux, diagnostic, hardening, exploitation",
        "questions": [
          {
            "id": "q1",
            "label": "Q1 - Diagnostic Linux",
            "text": "Quelles sont les premières vérifications à faire sur un serveur Linux lent en production ?",
            "expectedAnswer": [
              "CPU, mémoire, swap, disque, réseau",
              "Outils de diagnostic système",
              "Analyse des logs",
              "Approche méthodique"
            ]
          },
          {
            "id": "q2",
            "label": "Q2 - Load average",
            "text": "Quelle différence entre load average, CPU usage et iowait ?",
            "expectedAnswer": [
              "Load = charge globale / processus en attente ou exécutables",
              "CPU usage = occupation CPU",
              "iowait = attente E/S",
              "Interprétation selon contexte"
            ]
          },
          {
            "id": "q3",
            "label": "Q3 - Mémoire Linux",
            "text": "Comment analyses-tu un problème de mémoire sur un serveur Linux ?",
            "expectedAnswer": [
              "free, vmstat, top/htop",
              "RAM, cache, buffers, swap",
              "OOM killer éventuel",
              "Lien avec le process fautif"
            ]
          },
          {
            "id": "q4",
            "label": "Q4 - Disque et filesystem",
            "text": "Que vérifies-tu lorsqu’un serveur a des erreurs disque ou un espace saturé ?",
            "expectedAnswer": [
              "df, du, dmesg, logs",
              "Capacité et inode",
              "Erreurs filesystem ou matérielles",
              "Nettoyage / remédiation"
            ]
          },
          {
            "id": "q5",
            "label": "Q5 - Hardening Linux",
            "text": "Quelles mesures minimales de sécurisation mets-tu sur un Linux exposé en production ?",
            "expectedAnswer": [
              "Patching",
              "SSH durci",
              "Services inutiles désactivés",
              "Firewall, logs, moindre privilège"
            ]
          },
          {
            "id": "q6",
            "label": "Q6 - Support N2/N3",
            "text": "Comment gères-tu un incident complexe en tant que support N2/N3 ?",
            "expectedAnswer": [
              "Qualification et impact",
              "Collecte logs/métriques",
              "Diagnostic et contournement",
              "Escalade et communication"
            ]
          }
        ]
      },
      {
        "id": "containers",
        "title": "Conteneurs / Orchestration",
        "description": "Docker, Docker Swarm, Kubernetes, exploitation",
        "questions": [
          {
            "id": "q7",
            "label": "Q7 - Docker",
            "text": "Quel est le rôle de Docker dans une plateforme moderne ?",
            "expectedAnswer": [
              "Conteneurisation applicative",
              "Portabilité",
              "Isolation",
              "Support au déploiement"
            ]
          },
          {
            "id": "q8",
            "label": "Q8 - Docker vs Swarm vs Kubernetes",
            "text": "Quelle différence fais-tu entre Docker, Docker Swarm et Kubernetes ?",
            "expectedAnswer": [
              "Docker = runtime / conteneurisation",
              "Swarm = orchestration simple",
              "Kubernetes = orchestration avancée",
              "Choix selon besoin et complexité"
            ]
          },
          {
            "id": "q9",
            "label": "Q9 - Incident conteneur",
            "text": "Quels problèmes rencontre-t-on fréquemment sur une plateforme Docker en production ?",
            "expectedAnswer": [
              "Crash container",
              "Ressources insuffisantes",
              "Problèmes réseau",
              "Configuration ou image défectueuse"
            ]
          },
          {
            "id": "q10",
            "label": "Q10 - Kubernetes objets",
            "text": "Quels objets Kubernetes utilises-tu le plus souvent et à quoi servent-ils ?",
            "expectedAnswer": [
              "Pod",
              "Deployment",
              "Service",
              "ConfigMap / Secret / Ingress / Namespace"
            ]
          },
          {
            "id": "q11",
            "label": "Q11 - Pod en échec",
            "text": "Un pod ne démarre pas ou boucle en CrashLoopBackOff. Que fais-tu ?",
            "expectedAnswer": [
              "describe et logs",
              "Events Kubernetes",
              "Vérification config, image, secrets, probes",
              "Contrôle ressources / scheduling"
            ]
          },
          {
            "id": "q12",
            "label": "Q12 - RBAC",
            "text": "À quoi sert le RBAC dans Kubernetes ?",
            "expectedAnswer": [
              "Gestion des droits",
              "Moindre privilège",
              "Séparation des accès",
              "Sécurisation du cluster"
            ]
          },
          {
            "id": "q13",
            "label": "Q13 - Exploitation cluster",
            "text": "Quelles vérifications fais-tu avant une mise à jour d’un cluster Kubernetes ?",
            "expectedAnswer": [
              "Compatibilité versions",
              "Sauvegarde / rollback",
              "État cluster et workloads",
              "Planification du changement"
            ]
          },
          {
            "id": "q14",
            "label": "Q14 - KaaS / CaaS",
            "text": "Quels enjeux d’exploitation vois-tu sur une offre KaaS ou CaaS mutualisée ?",
            "expectedAnswer": [
              "Isolation clients",
              "Disponibilité",
              "Sécurité",
              "Standardisation et support"
            ]
          }
        ]
      },
      {
        "id": "automation",
        "title": "Automatisation / Scripting",
        "description": "Ansible, Python, Bash, automatisation opérationnelle",
        "questions": [
          {
            "id": "q15",
            "label": "Q15 - Ansible structure",
            "text": "Comment structures-tu un projet Ansible propre ?",
            "expectedAnswer": [
              "Playbooks",
              "Roles",
              "Inventory",
              "Variables par environnement"
            ]
          },
          {
            "id": "q16",
            "label": "Q16 - Idempotence",
            "text": "Pourquoi l’idempotence est-elle importante avec Ansible ?",
            "expectedAnswer": [
              "Résultat stable",
              "Réduction des effets de bord",
              "Automatisation fiable",
              "Rejouabilité"
            ]
          },
          {
            "id": "q17",
            "label": "Q17 - Cas d’usage Ansible",
            "text": "Quelles tâches d’infrastructure automatiserais-tu avec Ansible ?",
            "expectedAnswer": [
              "Déploiement",
              "Configuration système",
              "Mises à jour",
              "Contrôles récurrents"
            ]
          },
          {
            "id": "q18",
            "label": "Q18 - Bash ou Python",
            "text": "Quand utiliser Bash, et quand préférer Python ?",
            "expectedAnswer": [
              "Bash pour tâches shell simples",
              "Python pour logique complexe",
              "Maintenabilité",
              "Choix selon contexte"
            ]
          },
          {
            "id": "q19",
            "label": "Q19 - Script d’exploitation",
            "text": "Que doit contenir un bon script d’exploitation pour être fiable en production ?",
            "expectedAnswer": [
              "Gestion des erreurs",
              "Logs / sorties claires",
              "Paramétrage",
              "Lisibilité et robustesse"
            ]
          },
          {
            "id": "q20",
            "label": "Q20 - Automatisation run",
            "text": "Donne des exemples de tâches de run que tu automatiserais en priorité.",
            "expectedAnswer": [
              "Healthchecks",
              "Déploiements",
              "Collecte d’informations",
              "Reporting / nettoyage / remédiation simple"
            ]
          }
        ]
      },
      {
        "id": "cicd",
        "title": "CI/CD / Git",
        "description": "Pipelines, Git, GitLab, industrialisation",
        "questions": [
          {
            "id": "q21",
            "label": "Q21 - Pipeline CI/CD",
            "text": "Quels sont les composants essentiels d’un pipeline CI/CD fiable ?",
            "expectedAnswer": [
              "Build / validation",
              "Tests",
              "Déploiement",
              "Rollback / traçabilité"
            ]
          },
          {
            "id": "q22",
            "label": "Q22 - Déploiement sécurisé",
            "text": "Comment sécuriser un déploiement sur une plateforme de production ?",
            "expectedAnswer": [
              "Validation avant prod",
              "Contrôles automatiques",
              "Rollback",
              "Gestion du risque"
            ]
          },
          {
            "id": "q23",
            "label": "Q23 - Git workflow",
            "text": "Comment organises-tu un workflow Git propre pour des projets d’infra ?",
            "expectedAnswer": [
              "Branches claires",
              "Merge requests",
              "Revue de code",
              "Historique traçable"
            ]
          },
          {
            "id": "q24",
            "label": "Q24 - GitLab",
            "text": "Quel usage fais-tu de GitLab dans des projets de conteneurisation ou d’automatisation ?",
            "expectedAnswer": [
              "Gestion dépôt",
              "CI/CD",
              "Revue de code",
              "Traçabilité projet"
            ]
          },
          {
            "id": "q25",
            "label": "Q25 - Secrets et configuration",
            "text": "Comment sépares-tu code, configuration et secrets dans un projet DevOps ?",
            "expectedAnswer": [
              "Séparation claire",
              "Variables / fichiers dédiés",
              "Pas de secret en dur",
              "Gestion sécurisée"
            ]
          }
        ]
      },
      {
        "id": "monitoring",
        "title": "Supervision / Observabilité",
        "description": "Grafana, monitoring infra, alerting",
        "questions": [
          {
            "id": "q26",
            "label": "Q26 - Grafana dashboards",
            "text": "Quels dashboards Grafana mets-tu en place pour superviser une plateforme de conteneurs ?",
            "expectedAnswer": [
              "CPU, RAM, disque, réseau",
              "Santé des nœuds",
              "Santé pods / conteneurs",
              "Disponibilité services"
            ]
          },
          {
            "id": "q27",
            "label": "Q27 - Alerting",
            "text": "Comment construis-tu des alertes utiles sans générer trop de bruit ?",
            "expectedAnswer": [
              "Seuils pertinents",
              "Faux positifs réduits",
              "Criticité",
              "Alertes actionnables"
            ]
          },
          {
            "id": "q28",
            "label": "Q28 - Monitoring cluster",
            "text": "Quels signaux te permettent de voir rapidement qu’un cluster Kubernetes se dégrade ?",
            "expectedAnswer": [
              "Nœuds NotReady",
              "Pods en erreur",
              "Hausse latence / saturation",
              "Alertes capacité / disponibilité"
            ]
          },
          {
            "id": "q29",
            "label": "Q29 - Reporting",
            "text": "Qu’attends-tu d’un dashboard destiné à une équipe d’exploitation ?",
            "expectedAnswer": [
              "Lisibilité",
              "Indicateurs actionnables",
              "Vue synthétique puis détail",
              "Aide au diagnostic"
            ]
          }
        ]
      },
      {
        "id": "production",
        "title": "Run / Incident / Fiabilité",
        "description": "Exploitation, incidents, maintenance, support client",
        "questions": [
          {
            "id": "q30",
            "label": "Q30 - Incident critique",
            "text": "Quelles sont tes premières actions lors d’une alerte critique de production ?",
            "expectedAnswer": [
              "Qualifier l’incident",
              "Mesurer l’impact",
              "Collecter les éléments",
              "Stabiliser / communiquer"
            ]
          },
          {
            "id": "q31",
            "label": "Q31 - Priorisation",
            "text": "Comment priorises-tu entre incident client, tâche planifiée, maintenance et nouvelle demande ?",
            "expectedAnswer": [
              "Impact métier",
              "Urgence / SLA",
              "Arbitrage équipe",
              "Replanification claire"
            ]
          },
          {
            "id": "q32",
            "label": "Q32 - Changement en production",
            "text": "Comment prépares-tu un changement technique en production pour réduire le risque ?",
            "expectedAnswer": [
              "Pré-checks",
              "Plan de déploiement",
              "Rollback",
              "Communication / suivi"
            ]
          },
          {
            "id": "q33",
            "label": "Q33 - Post-mortem",
            "text": "Que doit contenir un bon retour d’expérience après incident ?",
            "expectedAnswer": [
              "Cause",
              "Impact",
              "Chronologie",
              "Actions correctives"
            ]
          },
          {
            "id": "q34",
            "label": "Q34 - Support client",
            "text": "Comment expliques-tu un incident technique à un client ou à une équipe non experte ?",
            "expectedAnswer": [
              "Clarté",
              "Vocabulaire adapté",
              "Impact expliqué",
              "Plan d’action communiqué"
            ]
          }
        ]
      },
      {
        "id": "delivery",
        "title": "Projet / Méthodologie / PoC",
        "description": "Agile, collaboration, validation technique",
        "questions": [
          {
            "id": "q35",
            "label": "Q35 - Agile",
            "text": "Comment travailles-tu dans une équipe Agile quand il y a du run et du build en parallèle ?",
            "expectedAnswer": [
              "Priorisation",
              "Coordination équipe",
              "Visibilité backlog",
              "Équilibre entre incidents et projets"
            ]
          },
          {
            "id": "q36",
            "label": "Q36 - PoC Kubernetes",
            "text": "Qu’est-ce que tu cherches à valider dans un PoC Kubernetes avant industrialisation ?",
            "expectedAnswer": [
              "Faisabilité",
              "Performance / stabilité",
              "Exploitabilité",
              "Capacité à passer en production"
            ]
          },
          {
            "id": "q37",
            "label": "Q37 - Raspberry Pi / labo",
            "text": "Quel intérêt vois-tu à utiliser un environnement de labo ou des Raspberry Pi pour valider une architecture ?",
            "expectedAnswer": [
              "Prototype à coût réduit",
              "Validation technique",
              "Apprentissage / expérimentation",
              "Limites à connaître"
            ]
          },
          {
            "id": "q38",
            "label": "Q38 - Vision globale DevOps/SRE",
            "text": "Pour toi, quelle est la différence entre une posture DevOps et une posture SRE ?",
            "expectedAnswer": [
              "DevOps = culture / collaboration / automation",
              "SRE = fiabilité / exploitation / objectifs de service",
              "Complémentarité",
              "Orientation prod"
            ]
          }
        ]
      }
    ]
  },
  "project-manager.en.json": {
    "meta": {
      "title": "Project Manager interview",
      "subtitle": "Structured interview covering practical scenarios and professional judgment.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Insufficient",
        "1": "Partial",
        "2": "Satisfactory"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Satisfactory"
        },
        {
          "min": 50,
          "label": "Needs further discussion"
        },
        {
          "min": 0,
          "label": "Insufficient"
        }
      ]
    },
    "sections": [
      {
        "id": "planning",
        "title": "Planning",
        "description": "",
        "questions": [
          {
            "id": "scope",
            "label": "Defining scope",
            "text": "How do you turn a broad request into an actionable project plan?",
            "expectedAnswer": [
              "Clarify objectives and stakeholders",
              "Define deliverables and acceptance criteria",
              "Identify dependencies and milestones"
            ]
          },
          {
            "id": "estimate",
            "label": "Estimation",
            "text": "How would you build a schedule when estimates are uncertain?",
            "expectedAnswer": [
              "Involve the people doing the work",
              "Identify assumptions and dependencies",
              "Use ranges and revisit the plan"
            ]
          }
        ]
      },
      {
        "id": "delivery",
        "title": "Delivery",
        "description": "",
        "questions": [
          {
            "id": "delay",
            "label": "Handling delays",
            "text": "A dependency threatens a milestone. What do you do?",
            "expectedAnswer": [
              "Assess impact and options",
              "Discuss trade-offs with stakeholders",
              "Update the plan and communicate decisions"
            ]
          },
          {
            "id": "change",
            "label": "Change in scope",
            "text": "How would you handle a major new request during delivery?",
            "expectedAnswer": [
              "Clarify the need",
              "Assess impact on scope, time and resources",
              "Agree on a decision and update the plan"
            ]
          }
        ]
      },
      {
        "id": "collaboration",
        "title": "Collaboration",
        "description": "",
        "questions": [
          {
            "id": "conflict",
            "label": "Resolving disagreement",
            "text": "Two stakeholders disagree on priorities. How would you proceed?",
            "expectedAnswer": [
              "Understand each perspective",
              "Compare priorities against objectives and constraints",
              "Document the decision and owner"
            ]
          },
          {
            "id": "status",
            "label": "Project reporting",
            "text": "What would you include in a concise project status update?",
            "expectedAnswer": [
              "Progress against milestones",
              "Risks, blockers and decisions needed",
              "Next actions and owners"
            ]
          }
        ]
      }
    ]
  },
  "project-manager.fr.json": {
    "meta": {
      "title": "Entretien chef de projet",
      "subtitle": "Entretien structuré autour de situations pratiques et du jugement professionnel.",
      "maxScorePerQuestion": 2
    },
    "grading": {
      "labels": {
        "0": "Insuffisant",
        "1": "Partiel",
        "2": "Satisfaisant"
      },
      "globalLevels": [
        {
          "min": 70,
          "label": "Satisfaisant"
        },
        {
          "min": 50,
          "label": "À approfondir"
        },
        {
          "min": 0,
          "label": "Insuffisant"
        }
      ]
    },
    "sections": [
      {
        "id": "planning",
        "title": "Planification",
        "description": "",
        "questions": [
          {
            "id": "scope",
            "label": "Définition du périmètre",
            "text": "Comment transformes-tu une demande générale en plan de projet opérationnel ?",
            "expectedAnswer": [
              "Clarifier les objectifs et les parties prenantes",
              "Définir les livrables et leurs critères d’acceptation",
              "Identifier les dépendances et les jalons"
            ]
          },
          {
            "id": "estimate",
            "label": "Estimation",
            "text": "Comment construirais-tu un planning lorsque les estimations sont incertaines ?",
            "expectedAnswer": [
              "Associer les personnes qui réalisent le travail",
              "Identifier les hypothèses et dépendances",
              "Utiliser des fourchettes et réviser le plan"
            ]
          }
        ]
      },
      {
        "id": "delivery",
        "title": "Réalisation",
        "description": "",
        "questions": [
          {
            "id": "delay",
            "label": "Gestion des retards",
            "text": "Une dépendance menace un jalon. Que fais-tu ?",
            "expectedAnswer": [
              "Évaluer les conséquences et les options",
              "Discuter des arbitrages avec les parties prenantes",
              "Mettre à jour le plan et communiquer les décisions"
            ]
          },
          {
            "id": "change",
            "label": "Changement de périmètre",
            "text": "Comment gérerais-tu une demande importante en cours de réalisation ?",
            "expectedAnswer": [
              "Clarifier le besoin",
              "Évaluer l’effet sur le périmètre, le délai et les ressources",
              "Faire valider une décision et actualiser le plan"
            ]
          }
        ]
      },
      {
        "id": "collaboration",
        "title": "Collaboration",
        "description": "",
        "questions": [
          {
            "id": "conflict",
            "label": "Résolution d’un désaccord",
            "text": "Deux parties prenantes ne s’accordent pas sur les priorités. Comment procèdes-tu ?",
            "expectedAnswer": [
              "Comprendre chaque point de vue",
              "Comparer les priorités aux objectifs et contraintes",
              "Documenter la décision et son responsable"
            ]
          },
          {
            "id": "status",
            "label": "Suivi de projet",
            "text": "Que mettrais-tu dans un point d’avancement concis ?",
            "expectedAnswer": [
              "Avancement par rapport aux jalons",
              "Risques, blocages et décisions attendues",
              "Prochaines actions et responsables"
            ]
          }
        ]
      }
    ]
  },
  "software-qa.en.json": {
    "meta": {
      "title": "Software QA Interview",
      "subtitle": "Assess test design, defect management, and preparation for a production release.",
      "maxScorePerQuestion": 3
    },
    "grading": {
      "labels": {
        "0": "Insufficient",
        "1": "Needs further discussion",
        "2": "Satisfactory",
        "3": "Very satisfactory"
      },
      "globalLevels": [
        {
          "min": 80,
          "label": "Very satisfactory"
        },
        {
          "min": 60,
          "label": "Satisfactory"
        },
        {
          "min": 35,
          "label": "Needs further discussion"
        },
        {
          "min": 0,
          "label": "Insufficient"
        }
      ]
    },
    "sections": [
      {
        "id": "test-design",
        "title": "Test design",
        "description": "Turn a business rule into test cases with observable outcomes.",
        "questions": [
          {
            "id": "booking-boundaries",
            "label": "Boundary values",
            "text": "A form accepts 1 to 5 participants. Which cases would you test first?",
            "expectedAnswer": [
              "Test 0, 1, 5 and 6 participants",
              "State the expected result for each value",
              "Check what happens when the field is empty or the value is not a whole number"
            ]
          },
          {
            "id": "discount-rules",
            "label": "Combined rules",
            "text": "A discount depends on the cart total and the customer's status. How would you organize the test cases?",
            "expectedAnswer": [
              "List the combinations in a decision table",
              "Cover values at and around the threshold",
              "Check the final amount for each combination"
            ]
          }
        ]
      },
      {
        "id": "defect-management",
        "title": "Defect management",
        "description": "Make defects reproducible and provide the information needed to decide what to do.",
        "questions": [
          {
            "id": "defect-report",
            "label": "Reproducible defect report",
            "text": "A booking appears twice after confirmation. What would you include in the ticket?",
            "expectedAnswer": [
              "Specify the version, environment and starting data",
              "Describe the steps, actual result and expected result",
              "State how often it happens and how it affects users"
            ]
          },
          {
            "id": "intermittent-defect",
            "label": "Intermittent defect",
            "text": "The team cannot reproduce a reported defect. How would you continue the investigation?",
            "expectedAnswer": [
              "Collect the time of occurrence, context and relevant data",
              "Compare versions, environments and execution conditions",
              "Document your observations and attempts to reproduce the defect"
            ]
          }
        ]
      },
      {
        "id": "release-readiness",
        "title": "Release readiness",
        "description": "Prioritize test coverage and communicate risks.",
        "questions": [
          {
            "id": "focused-regression",
            "label": "Targeted regression testing",
            "text": "The shipping fee calculation changes and testing time is limited. What would you check first?",
            "expectedAnswer": [
              "Cover the usual purchase flow and the affected variants",
              "Check errors and edge cases around the changed rules",
              "Report any deferred tests and the associated risk"
            ]
          },
          {
            "id": "release-summary",
            "label": "Release test summary",
            "text": "How would you present test results to the team before the production release?",
            "expectedAnswer": [
              "Summarize what was tested and the results",
              "Present open defects and their consequences",
              "Explain what remains untested and give a release recommendation"
            ]
          }
        ]
      }
    ]
  },
  "software-qa.fr.json": {
    "meta": {
      "title": "Entretien QA logiciel",
      "subtitle": "Évaluer la conception des tests, le suivi des anomalies et la préparation d’une mise en production.",
      "maxScorePerQuestion": 3
    },
    "grading": {
      "labels": {
        "0": "Insuffisant",
        "1": "À approfondir",
        "2": "Satisfaisant",
        "3": "Très satisfaisant"
      },
      "globalLevels": [
        {
          "min": 80,
          "label": "Très satisfaisant"
        },
        {
          "min": 60,
          "label": "Satisfaisant"
        },
        {
          "min": 35,
          "label": "À approfondir"
        },
        {
          "min": 0,
          "label": "Insuffisant"
        }
      ]
    },
    "sections": [
      {
        "id": "test-design",
        "title": "Conception des tests",
        "description": "Passer d’une règle métier à des cas de test observables.",
        "questions": [
          {
            "id": "booking-boundaries",
            "label": "Valeurs limites",
            "text": "Un formulaire accepte de 1 à 5 participants. Quels cas testes-tu en priorité ?",
            "expectedAnswer": [
              "Tester 0, 1, 5 et 6 participants",
              "Préciser le résultat attendu pour chaque valeur",
              "Vérifier le comportement avec un champ vide ou une valeur non entière"
            ]
          },
          {
            "id": "discount-rules",
            "label": "Règles combinées",
            "text": "Une remise dépend du montant du panier et du statut du client. Comment organises-tu les cas de test ?",
            "expectedAnswer": [
              "Lister les combinaisons dans une table de décision",
              "Couvrir les valeurs situées au seuil et autour du seuil",
              "Vérifier le montant final pour chaque combinaison"
            ]
          }
        ]
      },
      {
        "id": "defect-management",
        "title": "Suivi des anomalies",
        "description": "Rendre une anomalie reproductible et utile à la décision.",
        "questions": [
          {
            "id": "defect-report",
            "label": "Signalement reproductible",
            "text": "Une réservation apparaît deux fois après validation. Que mets-tu dans le ticket ?",
            "expectedAnswer": [
              "Indiquer la version, l’environnement et les données de départ",
              "Décrire les étapes, le résultat observé et le résultat attendu",
              "Préciser la fréquence et l’impact pour l’utilisateur"
            ]
          },
          {
            "id": "intermittent-defect",
            "label": "Anomalie intermittente",
            "text": "L’équipe ne parvient pas à reproduire une anomalie signalée. Comment poursuis-tu l’investigation ?",
            "expectedAnswer": [
              "Recueillir l’heure, le contexte et les données utiles",
              "Comparer les versions, les environnements et les conditions d’exécution",
              "Documenter les observations et les tentatives de reproduction"
            ]
          }
        ]
      },
      {
        "id": "release-readiness",
        "title": "Préparation d’une livraison",
        "description": "Prioriser la couverture et communiquer les risques.",
        "questions": [
          {
            "id": "focused-regression",
            "label": "Régression ciblée",
            "text": "Le calcul des frais de livraison change et le délai de test est court. Que contrôles-tu en premier ?",
            "expectedAnswer": [
              "Couvrir le parcours d’achat courant et les variantes affectées",
              "Vérifier les erreurs et les cas limites autour des règles modifiées",
              "Signaler les cas reportés et le risque associé"
            ]
          },
          {
            "id": "release-summary",
            "label": "Bilan de validation",
            "text": "Comment présentes-tu à l’équipe les résultats des tests avant la mise en production ?",
            "expectedAnswer": [
              "Résumer le périmètre couvert et les résultats des tests",
              "Présenter les anomalies ouvertes et leurs conséquences",
              "Expliciter les zones non couvertes et la recommandation de livraison"
            ]
          }
        ]
      }
    ]
  }
};
