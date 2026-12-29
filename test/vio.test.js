import assert from 'node:assert/strict'
import { once } from 'node:events'
import net from 'node:net'
import { test } from 'node:test'
import { UpgradeScripts } from '../src/upgrades.js'
import { Vio } from '../src/vio.js'

const connect = async (t) => {
	const server = net.createServer().listen(0, '127.0.0.1')
	await once(server, 'listening')
	const { connect } = net.Socket.prototype
	t.mock.method(net.Socket.prototype, 'connect', function (_port, host) {
		return connect.call(this, server.address().port, host)
	})
	const statuses = []
	const logs = []
	const vio = new Vio(
		{ host: '127.0.0.1' },
		{ onStatus: (status) => statuses.push(status), onLog: (_level, message) => logs.push(message) },
	)
	t.after(() => {
		vio.destroy()
		server.close()
	})
	const [socket] = await once(server, 'connection')
	const received = async () => (await once(socket, 'data')).toString()
	return { socket, received, statuses, logs }
}

test('checks the model', async (t) => {
	const { socket, received, logs } = await connect(t)
	assert.equal(await received(), '\n')
	socket.write('TPcon2\r')
	socket.write('\n')
	assert.equal(await received(), '?\n')
	socket.write('DEV1024\r\n')
	assert.equal(await received(), '0,TPver\n')
	socket.write('E13\r\n')
	await t.waitFor(() => assert.ok(logs.includes('The VIO refused a command: value out of range')))
})

test('disconnects from another model', async (t) => {
	const { socket, received, statuses } = await connect(t)
	await received()
	socket.write('DEV99\r\n')
	await once(socket, 'close')
	assert.equal(statuses.at(-1), 'bad_config')
})

test('numbers saved as text are converted, and empty options are filled in', () => {
	const value = (v) => ({ isExpression: false, value: v })
	const actions = [
		{ actionId: 'recallviewandinput', options: { preset: value('012') } },
		{ actionId: 'PRinp', options: { value: value('0') } },
	]
	const { updatedActions } = UpgradeScripts[0]({ currentConfig: {} }, { config: null, actions, feedbacks: [] })
	assert.deepEqual(updatedActions, [
		{ actionId: 'recallviewandinput', options: { preset: value(12), input: value('0') } },
	])
})
