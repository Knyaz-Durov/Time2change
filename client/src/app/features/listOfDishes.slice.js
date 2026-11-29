import { createSlice } from "@reduxjs/toolkit"

const listOfDishesSlice = createSlice({
	name: "listOfDishesStore",
	initialState: [],
	reducers: {
		addDish: (state, action) => {
			state.push(action.payload)
		},
	},
})

export const { addDish } = listOfDishesSlice.actions
export default listOfDishesSlice.reducer
