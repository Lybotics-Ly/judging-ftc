<?php

use App\Models\Event;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $this->get('/dashboard')->assertRedirect('/login');
});

test('judges land on the scoring page', function () {
    $this->actingAs(User::factory()->judge()->create())->get('/dashboard')->assertRedirect('/scoring');
});

test('admins only see their own events', function () {
    $event = Event::factory()->create();
    Event::factory()->create();

    $this->actingAs(adminFor($event))->get('/dashboard')
        ->assertInertia(fn (Assert $page) => $page->component('dashboard')->has('events', 1)->where('events.0.id', $event->id));
});

test('people cannot register themselves', function () {
    $this->get('/register')->assertNotFound();
});
