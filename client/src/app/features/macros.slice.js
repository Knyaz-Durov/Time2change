import { createSlice } from "@reduxjs/toolkit"
const macrosInitialState = {
	Калории: 0,
	Белок: 0,
	Жиры: 0,
	Углеводы: 0,
}
const macrosSlice = createSlice({
	name: "macrosStore",
	initialState: macrosInitialState,
	reducers: {
		addValue: (state, action) => {
			for (const [key, value] of Object.entries(action.payload)) {
				state[key] += Number(value)
			}
		},
	},
})

export const { addValue } = macrosSlice.actions
export default macrosSlice.reducer
