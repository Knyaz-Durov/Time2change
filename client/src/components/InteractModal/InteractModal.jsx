import "./InteractModal.css"
import AddModal from "../AddModal/AddModal"
import ListModal from "../ListModal/ListModal"

const InteractModal = ({ handleClose, activeModal }) => {
	return (
		<div className='modal-overlay' onClick={handleClose}>
			<div className='modal-window' onClick={e => e.stopPropagation()}>
				{activeModal === "add" ? (
					<AddModal handleClose={handleClose} />
				) : (
					<ListModal />
				)}
			</div>
		</div>
	)
}

export default InteractModal
