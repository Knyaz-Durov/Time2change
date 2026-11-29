import { useState } from "react"
import Display from "../components/Display/Display.jsx"
import InteractButtons from "../components/InteractButtons/InteractButtons.jsx"
import InteractModal from "../components/InteractModal/InteractModal.jsx"

const Home = () => {
	const titlesForDisplay = ["Калории", "Белок", "Жиры", "Углеводы"]
	const [activeModal, setActiveModal] = useState(null)

	const handleClose = () => {
		setActiveModal(null)
	}
	return (
		<>
			{activeModal ? (
				<InteractModal handleClose={handleClose} activeModal={activeModal} />
			) : (
				<>
					<h1>Сегодня употреблено:</h1>
					{titlesForDisplay.map(title => (
						<Display key={title} title={title} />
					))}
					<InteractButtons handleOpen={setActiveModal} />
				</>
			)}
		</>
	)
}

export default Home
