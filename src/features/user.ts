type StudentStrand = "ABM" | "STEM" | "HUMMS";
type StudentCategory ="junior" | "senior";
type StudentGrade = "7" | "8" | "9" | "10" | "11" | "12";
type UserStatus = "active" | "inactive" | "banned";
type UserRole = "user" | "admin" | "manager";

interface UserProfile {
    id: string;
    name: string | null;
    phone: string | null;
    email: string;
    created_on: string;
    role: UserRole;
    status: UserStatus;
    last_signed_in?: string | null;
}

type UserProfileDocument = Omit<UserProfile, "id" | "role" | "status" | "phone"> & {
    phone?: UserProfile["phone"];
    role_id: string;
    status: string;
};

interface StudentProfile extends UserProfile {
    student_id: string;
    strand: StudentStrand | null;
    category: StudentCategory;
    grade: StudentGrade;
}
