const ListItem = ({ dish, number }) => {
	const [, macros] = dish
	return (
		<>
			<h3>Dish {number}</h3>
			<h2>
				К: {+macros.Калории} Б: {+macros.Белок} Ж:{" "}
				{+macros.Жиры} У: {+macros.Углеводы}
			</h2>
		</>
	)
}
export default ListItem
