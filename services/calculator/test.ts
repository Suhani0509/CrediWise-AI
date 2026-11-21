import { calculateUtilization } from "./calculateUtilization";
import { CreditProfile } from "../../types/credit";

const profile: CreditProfile = {
    monthlyIncome: 80000,
    currentCibilScore: 684,
    hardEnquiries: 2,
    missedPayments: 0,

    creditCards: [
        {
            id: "1",
            bank: "HDFC",
            creditLimit: 100000,
            outstandingBalance: 35000,
            minimumDue: 2500,
            paymentDueDate: new Date(),
            openedOn: new Date(),
        },
        {
            id: "2",
            bank: "ICICI",
            creditLimit: 50000,
            outstandingBalance: 15000,
            minimumDue: 1200,
            paymentDueDate: new Date(),
            openedOn: new Date(),
        },
    ],

    loans: [],
};

console.log(calculateUtilization(profile));