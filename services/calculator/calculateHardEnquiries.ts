import { CreditProfile } from "@/types/credit";

export interface HardEnquiryResult {
    enquiries: number;
    status: "Excellent" | "Good" | "Fair" | "Poor";
}

export function calculateHardEnquiries(
    profile: CreditProfile
): HardEnquiryResult {

    const enquiries = profile.hardEnquiries;

    let status: HardEnquiryResult["status"];

    if (enquiries <= 2)
        status = "Excellent";
    else if (enquiries <= 4)
        status = "Good";
    else if (enquiries <= 6)
        status = "Fair";
    else
        status = "Poor";

    return {
        enquiries,
        status,
    };
}