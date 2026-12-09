import { Type, type FunctionDeclaration } from "@google/genai";
import ratesData from "@/data/sri-lanka-bank-rates.json";

type LoanProduct = { minRate: number | null; maxRate: number | null; maxTenureYears?: number | null; notes?: string };
type DepositProduct = { rate: number | null; notes?: string };

export interface BankRecord {
  name: string;
  shortName?: string;
  personalLoan?: LoanProduct;
  housingLoan?: LoanProduct;
  vehicleLoan?: LoanProduct;
  fixedDeposit12Month?: DepositProduct;
  savingsAccount?: DepositProduct;
}

const dataset = ratesData as unknown as {
  lastUpdated: string;
  currency: string;
  banks: BankRecord[];
};

export type BankingProductKey =
  | "personalLoan"
  | "housingLoan"
  | "vehicleLoan"
  | "fixedDeposit12Month"
  | "savingsAccount";

export const BANKING_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "compare_bank_rates",
    description:
      "Compare and rank Sri Lankan banks for a specific banking product (personalLoan, housingLoan, vehicleLoan, fixedDeposit12Month, savingsAccount).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        product: {
          type: Type.STRING,
          description:
            "Product key: 'personalLoan', 'housingLoan', 'vehicleLoan', 'fixedDeposit12Month', or 'savingsAccount'.",
        },
        sortOrder: {
          type: Type.STRING,
          description: "Use 'lowest' for loan rates or 'highest' for deposit/savings yields.",
        },
        limit: {
          type: Type.INTEGER,
          description: "Maximum number of banks to return (default 5).",
        },
      },
      required: ["product"],
    },
  },
  {
    name: "get_bank_details",
    description: "Get all curated loan and deposit rates for a specific Sri Lankan bank by full or short name.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        bankName: {
          type: Type.STRING,
          description: "Full or short bank name, e.g. 'BOC', 'Sampath', 'HNB', 'Commercial Bank'.",
        },
      },
      required: ["bankName"],
    },
  },
  {
    name: "calculate_emi",
    description:
      "Calculate monthly loan installment (EMI), total repayment, and total interest in LKR given principal, annual interest rate %, and tenure in months.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        principalLkr: {
          type: Type.NUMBER,
          description: "Loan amount in Sri Lankan Rupees (LKR).",
        },
        annualRatePercent: {
          type: Type.NUMBER,
          description: "Annual interest rate percentage, e.g. 12.5.",
        },
        tenureMonths: {
          type: Type.INTEGER,
          description: "Loan repayment duration in months, e.g. 60 for 5 years.",
        },
      },
      required: ["principalLkr", "annualRatePercent", "tenureMonths"],
    },
  },
  {
    name: "assess_loan_affordability",
    description:
      "Evaluate borrower debt-to-income (DTI) ratio, safe monthly EMI ceiling (40% of monthly income), and estimated maximum borrowing capacity in LKR.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        monthlyIncomeLkr: {
          type: Type.NUMBER,
          description: "Gross or net monthly income in LKR.",
        },
        existingMonthlyDebtLkr: {
          type: Type.NUMBER,
          description: "Existing monthly loan/lease/credit obligations in LKR (0 if none).",
        },
        proposedEmiLkr: {
          type: Type.NUMBER,
          description: "Optional proposed new loan monthly installment in LKR.",
        },
        annualRatePercent: {
          type: Type.NUMBER,
          description: "Assumed annual interest rate % for capacity estimate (default 13.0).",
        },
        tenureMonths: {
          type: Type.INTEGER,
          description: "Assumed tenure in months for capacity estimate (default 60).",
        },
      },
      required: ["monthlyIncomeLkr"],
    },
  },
  {
    name: "get_document_checklist",
    description: "Return a checklist of standard documents required by Sri Lankan banks for a loan or deposit type.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description:
            "One of: 'personal_loan', 'housing_loan', 'vehicle_lease', 'sme_business_loan', 'fixed_deposit'.",
        },
        employmentType: {
          type: Type.STRING,
          description: "Optional: 'salaried' or 'self_employed'.",
        },
      },
      required: ["category"],
    },
  },
];

function computeEmi(principal: number, annualRate: number, months: number) {
  if (principal <= 0 || months <= 0) {
    return { error: "Principal and tenureMonths must be positive numbers." };
  }
  const monthlyRate = annualRate / 12 / 100;
  const emi =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1);
  const totalPayment = emi * months;
  const totalInterest = totalPayment - principal;

  return {
    currency: "LKR",
    principalLkr: Math.round(principal),
    annualRatePercent: annualRate,
    tenureMonths: months,
    monthlyEmiLkr: Math.round(emi),
    totalPaymentLkr: Math.round(totalPayment),
    totalInterestLkr: Math.round(totalInterest),
  };
}

export function executeBankingTool(
  name: string,
  args: Record<string, unknown> = {}
): { result: Record<string, unknown>; summary: string } {
  switch (name) {
    case "compare_bank_rates": {
      const product = String(args.product || "personalLoan") as BankingProductKey;
      const isDeposit = product === "fixedDeposit12Month" || product === "savingsAccount";
      const sortOrder = String(args.sortOrder || (isDeposit ? "highest" : "lowest"));
      const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 15);

      const entries = dataset.banks
        .map((bank) => {
          if (isDeposit) {
            const dep = bank[product] as DepositProduct | undefined;
            if (!dep || typeof dep.rate !== "number") return null;
            return {
              bank: bank.name,
              shortName: bank.shortName ?? bank.name,
              ratePercent: dep.rate,
            };
          }
          const loan = bank[product] as LoanProduct | undefined;
          if (!loan || typeof loan.minRate !== "number") return null;
          return {
            bank: bank.name,
            shortName: bank.shortName ?? bank.name,
            minRatePercent: loan.minRate,
            maxRatePercent: loan.maxRate,
            maxTenureYears: loan.maxTenureYears ?? null,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      entries.sort((a, b) => {
        const va = ("ratePercent" in a ? a.ratePercent : a.minRatePercent) ?? 0;
        const vb = ("ratePercent" in b ? b.ratePercent : b.minRatePercent) ?? 0;
        return sortOrder === "highest" ? vb - va : va - vb;
      });

      const top = entries.slice(0, limit);
      return {
        summary: `Compared ${top.length} banks for ${product} (${sortOrder})`,
        result: {
          lastUpdated: dataset.lastUpdated,
          currency: dataset.currency,
          product,
          sortOrder,
          results: top,
        },
      };
    }

    case "get_bank_details": {
      const query = String(args.bankName || "").toLowerCase().trim();
      const match = dataset.banks.find(
        (b) =>
          b.name.toLowerCase().includes(query) ||
          (b.shortName && b.shortName.toLowerCase().includes(query))
      );
      if (!match) {
        return {
          summary: `No curated record found for "${args.bankName}"`,
          result: {
            found: false,
            availableBanks: dataset.banks.map((b) => b.name),
          },
        };
      }
      return {
        summary: `Fetched curated rates for ${match.name}`,
        result: {
          found: true,
          lastUpdated: dataset.lastUpdated,
          currency: dataset.currency,
          bank: match,
        },
      };
    }

    case "calculate_emi": {
      const principal = Number(args.principalLkr) || 0;
      const rate = Number(args.annualRatePercent) || 0;
      const months = Math.round(Number(args.tenureMonths) || 0);
      const calc = computeEmi(principal, rate, months);
      return {
        summary:
          "error" in calc
            ? "Invalid EMI parameters"
            : `EMI: LKR ${calc.monthlyEmiLkr.toLocaleString()}/mo for ${months}m @ ${rate}%`,
        result: calc,
      };
    }

    case "assess_loan_affordability": {
      const income = Number(args.monthlyIncomeLkr) || 0;
      const existingDebt = Math.max(Number(args.existingMonthlyDebtLkr) || 0, 0);
      const proposedEmi = Math.max(Number(args.proposedEmiLkr) || 0, 0);
      const rate = Number(args.annualRatePercent) || 13.0;
      const months = Math.round(Number(args.tenureMonths) || 60);

      if (income <= 0) {
        return {
          summary: "Invalid monthly income",
          result: { error: "monthlyIncomeLkr must be greater than 0." },
        };
      }

      const safeMaxTotalDebt = income * 0.4;
      const availableMonthlyEmiCapacity = Math.max(safeMaxTotalDebt - existingDebt, 0);
      const totalDebtWithProposed = existingDebt + proposedEmi;
      const dtiPercent = Math.round((totalDebtWithProposed / income) * 1000) / 10;

      // Invert EMI formula to estimate maximum principal at given rate & tenure
      const r = rate / 12 / 100;
      const maxLoanPrincipal =
        availableMonthlyEmiCapacity <= 0
          ? 0
          : r === 0
            ? availableMonthlyEmiCapacity * months
            : (availableMonthlyEmiCapacity * (Math.pow(1 + r, months) - 1)) /
              (r * Math.pow(1 + r, months));

      const riskTier =
        dtiPercent <= 35 ? "Healthy" : dtiPercent <= 45 ? "Moderate" : "Stretched";

      return {
        summary: `DTI ${dtiPercent}% (${riskTier}) · Safe capacity LKR ${Math.round(availableMonthlyEmiCapacity).toLocaleString()}/mo`,
        result: {
          currency: "LKR",
          monthlyIncomeLkr: Math.round(income),
          existingMonthlyDebtLkr: Math.round(existingDebt),
          safeDtiCeilingPercent: 40,
          availableMonthlyEmiCapacityLkr: Math.round(availableMonthlyEmiCapacity),
          projectedDtiPercent: dtiPercent,
          riskTier,
          estimatedMaxLoanLkr: Math.round(maxLoanPrincipal),
          assumptions: { annualRatePercent: rate, tenureMonths: months },
        },
      };
    }

    case "get_document_checklist": {
      const category = String(args.category || "personal_loan").toLowerCase();
      const employment = String(args.employmentType || "salaried").toLowerCase();

      const commonId = [
        "National Identity Card (NIC) or valid Passport (bring original + photocopy — never share numbers in chat)",
        "Recent utility bill or Grama Niladhari residence confirmation (within 3 months)",
        "Completed bank application form (Doctor Bank AI can fill the PDF for you)",
      ];

      const incomeDocs =
        employment === "self_employed"
          ? [
              "Business Registration Certificate (BR) & Form 1/20 where applicable",
              "Last 6–12 months business & personal bank statements",
              "Certified financial statements / audited accounts or tax returns for the past 2 years",
            ]
          : [
              "Last 3–6 months salary slips",
              "Employer confirmation letter stating designation, service tenure, and gross/net pay",
              "Last 6 months salary-crediting bank statements",
            ];

      const extraByCategory: Record<string, string[]> = {
        personal_loan: ["Guarantor's NIC copy & income proof (if requested by the bank)"],
        housing_loan: [
          "Title deed & 30-year pedigree / extract of title",
          "Approved building plan, survey plan, & local authority street line / non-vesting certificates",
          "Valuation report from a bank-approved valuer & Bill of Quantities (if constructing)",
        ],
        vehicle_lease: [
          "Proforma invoice from the dealer (unregistered) or Vehicle Registration Certificate (CR) + Revenue License",
          "Valuation report from an approved valuer (for registered vehicles)",
          "Comprehensive motor insurance quotation assigned to the bank/financier",
        ],
        sme_business_loan: [
          "Business plan & 12-month cash flow projection",
          "Collateral / security details (property deed, FD lien, or machinery invoices)",
          "Invoices or supplier quotations for equipment/working capital purchase",
        ],
        fixed_deposit: [
          "Initial deposit funds (cash, cheque, or internal account transfer)",
          "Completed Fixed Deposit mandate & nominee details",
        ],
      };

      const checklist = [
        ...commonId,
        ...(category === "fixed_deposit" ? [] : incomeDocs),
        ...(extraByCategory[category] ?? extraByCategory.personal_loan),
      ];

      return {
        summary: `Prepared ${checklist.length}-item checklist for ${category}`,
        result: {
          category,
          employmentType: employment,
          checklist,
          securityReminder:
            "Keep NIC numbers, passport numbers, and bank account numbers offline until you inspect and print/submit your form.",
        },
      };
    }

    default:
      return {
        summary: `Unknown tool ${name}`,
        result: { error: `Unknown tool: ${name}` },
      };
  }
}
