import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { Processor } from '../src/processor.js'
import { UpgradeScripts } from '../src/upgrades.js'

async function connect(t, password) {
	const { connect } = net.Socket.prototype
	const server = net.createServer().listen(0, '127.0.0.1')
	await once(server, 'listening')
	// The VP-42H always uses port 8023
	t.mock.method(net.Socket.prototype, 'connect', function () {
		return connect.call(this, server.address().port, '127.0.0.1')
	})
	const seen = []
	const waiting = new Set()
	const add = (entry) => {
		seen.push(entry)
		for (const check of waiting) check()
	}
	const until = (pattern) =>
		new Promise((resolve) => {
			const check = () => {
				const found = seen.find((entry) => pattern.test(entry))
				if (!found) return
				waiting.delete(check)
				resolve(found)
			}
			waiting.add(check)
			check()
		})
	const device = new Processor(
		{ host: '127.0.0.1', password },
		{
			onStatus: (status, message) => add(`${status} ${message ?? ''}`),
			onLog: (level, message) => add(`${level}: ${message}`),
		},
	)
	const [socket] = await once(server, 'connection')
	t.after(() => {
		device.destroy()
		socket.destroy()
		server.close()
	})
	const received = async () => (await once(socket, 'data')).toString()
	return { device, socket, received, seen, until }
}

test('logs in, then waits for each answer before sending the next command', async (t) => {
	const { device, socket, received, until } = await connect(t, 'abcdef01')
	socket.write('\r\nEnter pass')
	socket.write('word:')
	assert.equal(await received(), 'abcdef01\n')
	socket.write('\r\nWelcome to VP-42H.\r\n')
	await until(/^ok/)
	device.send('set,11,11,0,3')
	device.send('set,0,41,2,1')
	assert.equal(await received(), 'set,11,11,0,3\n')
	socket.write('ack,11,11,0,3\n')
	assert.equal(await received(), 'set,0,41,2,1\n')
	socket.write('err,set,0,41,2,1\n')
	await until(/refused set,0,41,2,1/)
})

test('reports a wrong password', async (t) => {
	const wrong = await connect(t, 'abcdef01')
	wrong.socket.write('Enter password:')
	await wrong.received()
	wrong.socket.write('Enter password:')
	await wrong.until(/^authentication_failure .*did not accept/)
	wrong.device.send('set,11,11,0,3')
	await wrong.until(/Not logged in/)
	assert.ok(!wrong.seen.some((entry) => entry.startsWith('ok')))
	assert.ok(!wrong.seen.some((entry) => entry.includes('abcdef01')))
})

test('works with firmware that sends nothing after connecting', async (t) => {
	const { device, received } = await connect(t)
	device.send('set,11,11,0,3')
	assert.equal(await received(), 'set,11,11,0,3\n')
})

test('numbers saved as text are converted, but not the show/hide choice', () => {
	const action = (actionId, value) => ({ actionId, options: { value: { isExpression: false, value } } })
	const { updatedActions } = UpgradeScripts[0](
		{ currentConfig: {} },
		{
			actions: [
				action('specify_transition_time', '500'),
				action('adjust_overallvolume', ''),
				action('showhide_layer', '1'),
			],
		},
	)
	assert.deepEqual(updatedActions, [action('specify_transition_time', 500)])
})
