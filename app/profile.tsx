import { Header } from "@/components/ui/header/header";
import { UserInfo } from "@/components/ui/userInfo/userInfo";
import { UserSessions } from "@/components/ui/userSession/userSession";
import { Sessions } from "@/dto/dto";
import { ScrollView } from "react-native";

const mockUserSessionsData: Sessions = {
    active: [
        {
            city: "Moscow",
            country: "Russia",
            country_img_url: "https://img.freepik.com/free-vector/illustration-russia-flag_53876-27016.jpg?semt=ais_hybrid&w=740&q=80",
            time: "2024-01-20T10:30:00.000Z",
            device: "iPhone 17 Pro",
            ip: "61.76.107.165",
        },
    ],

    this_device: {
        city: "omsk",
        country: "Russia",
        country_img_url: "https://img.freepik.com/free-vector/illustration-russia-flag_53876-27016.jpg?semt=ais_hybrid&w=740&q=80",
        time: "2024-01-20T10:30:00.000Z",
        device: "TECNO POVA NEO 2",
        ip: "236.188.106.132",
    }
}

function UserProfile () {
    return (
        <ScrollView style={{backgroundColor: "#0a0c10"}}>
            <Header/>
            <ScrollView style={{marginTop: 0}}>
                <UserInfo user={{
                    id: "306560d4-1311-4a0e-a84e-d669bb604e79",
                    name: "Viktor Grechman",
                    is_my: true,
                    phone_number: "+79235678901",
                    profile_status: "online",
                    risk_profile: "conservative",
                    is_private: false,
                    updated_at: "2024-01-20T10:30:00.000Z",
                    avatar: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTFHFX32cRN4y7mISr4UgQiv8AR1Z6REnEOow&s"],
                    email: "grecmanviktor6@gmail.com",
                    created_at: "2024-01-20T10:30:00.000Z",
                }} />
                
                <UserSessions session={mockUserSessionsData}/>
            </ScrollView>
        </ScrollView>
    )
};

export default UserProfile;
