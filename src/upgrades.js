const NUMBERS = { recallpreset: 'preset', recallview: 'view', recallviewandinput: 'preset', QFsel: 'value' }

// These options had no default in version 1
const MISSING_OPTIONS = {
	recallviewandinput: { input: '0' },
	PRinp: { value: '1' },
	OUpat: { 0: '0', value: '0' },
}

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: numbers were text, and some options could be left empty
	(_context, { actions }) => {
		const updatedActions = actions.filter(({ actionId, options }) => {
			let changed = false
			const number = options[NUMBERS[actionId]]
			if (typeof number?.value === 'string' && !number.isExpression && /^\s*\d+\s*$/.test(number.value)) {
				number.value = Number(number.value)
				changed = true
			}
			for (const [id, value] of Object.entries(MISSING_OPTIONS[actionId] ?? {})) {
				if (options[id]?.value) continue
				options[id] = { isExpression: false, value }
				changed = true
			}
			return changed
		})
		return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
	},
]
