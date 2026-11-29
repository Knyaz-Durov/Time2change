import { useSelector } from "react-redux"
import ListItem from "./ListItem"

const ListModal = () => {
	const dishes = useSelector(state => state.listOfDishesStore)
	return (
		<>
			{dishes.map((dish, index) => (
				<ListItem dish={dish} number={index + 1} key={index} />
			))}
		</>
	)
}

export default ListModal
