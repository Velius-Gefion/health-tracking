export default function ConcernCard ({ concern } : { concern : Concern }) {
    return (
        <div className="border m-2 p-2 rounded">
            <div className="border-b pb-1">
                <p>{concern.concern_StudentID}</p>
            </div>
            <p>{concern.concern_Date}</p>

            <p>{concern.concern_Time}</p>

            <p>{concern.concern_Text}</p>
            <p>{concern.concern_Text}</p>
        </div>
    )
}