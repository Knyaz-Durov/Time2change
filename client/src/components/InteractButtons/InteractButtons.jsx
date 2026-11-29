import "./InteractButtons.css"

const InteractButtons = ({ handleOpen }) => {
	return (
		<>
			<div className='interact_buttons'>
				<button className='cancel-button' onClick={() => handleOpen("list")}>
					Список добавленных
				</button>
				<button className='add-button' onClick={() => handleOpen("add")}>
					Добавить
				</button>
			</div>
		</>
	)
}

export default InteractButtons
