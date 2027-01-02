const NUMBER_ACTIONS = ['specify_transition_time', 'adjust_inputvolume', 'adjust_overallvolume']

// Companion counts how many of these have run, so only ever append to this list
export const UpgradeScripts = [
	// 2.0.0: numbers were text
	(_context, { actions }) => {
		const updatedActions = actions.filter(({ actionId, options }) => {
			const option = options.value
			if (!NUMBER_ACTIONS.includes(actionId) || option?.isExpression) return false
			if (typeof option?.value !== 'string' || !/^\s*\d+\s*$/.test(option.value)) return false
			option.value = Number(option.value)
			return true
		})
		return { updatedConfig: null, updatedActions, updatedFeedbacks: [] }
	},
]
