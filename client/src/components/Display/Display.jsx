import { useSelector } from "react-redux"
import "./Display.css"

const Display = ({ title }) => {
	const total = useSelector(state => state.macrosStore[title])

	return (
		<div className='display'>
			<h2>
				{title}: {total} / 100
			</h2>
		</div>
	)
}

export default Display
