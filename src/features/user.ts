type StudentStrand = "ABM" | "STEM" | "HUMMS";
type StudentGrade = "11" | "12";

interface UserProfile {
    id: string;
    name: string | null;
    phone: string | null;
    email: string;
    created_on: string;
    last_signed_in: string;
}

interface StudentProfile extends UserProfile {
    strand: StudentStrand;
    grade: StudentGrade;
}