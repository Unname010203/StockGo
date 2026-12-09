import { useNavigate } from "react-router";

function Dashboard() {
    const navigate = useNavigate();

    return (
        <>
            Dashboard page
            <button onClick={() => navigate(-1)}>Go back</button>
        </>
    );
}

export default Dashboard;
