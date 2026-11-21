export interface CreditCard {

    id: string;

    bank: string;

    creditLimit: number;

    outstandingBalance: number;

    minimumDue: number;

    paymentDueDate: Date;

    openedOn: Date;

    accountStatus?: "Active" | "Closed";

    issuer?: string;

}

export interface Loan {

    id: string;

    type:

    | "Home"

    | "Car"

    | "Education"

    | "Personal"

    | "Business";

    outstandingAmount: number;

    emi: number;

    interestRate: number;

    openedOn?: Date;

    status?: "Active" | "Closed";

}

export interface CreditProfile {

    monthlyIncome: number;

    currentCibilScore: number;

    creditCards: CreditCard[];

    loans: Loan[];

    hardEnquiries: number;

    missedPayments: number;

    creditMix?: {
        secured: number;
        unsecured: number;
    };

}