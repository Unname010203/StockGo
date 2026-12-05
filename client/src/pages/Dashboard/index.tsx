import { useEffect } from "react";
import { useNavigate } from "react-router";
import useAuthStore from "../../stores/useAuthStore";

function Dashboard() {
    const navigate = useNavigate();
    const user = useAuthStore((s) => s.user);

    useEffect(() => {
        if (user == null) navigate("/login");
    }, []);

    return (
        <>
            Dashboard page
            <button onClick={() => navigate(-1)}>Go back</button>
        </>
    );
}

export default Dashboard;
